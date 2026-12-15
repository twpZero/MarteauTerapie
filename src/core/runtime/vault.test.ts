import { generateSymmetricKey, open, seal, type SymmetricKey } from '../crypto/encryption';
import type { DomainEvent } from '../events';
import { defineProjection } from '../projection';
import { defineModule } from '../module';
import { InMemoryEventStore } from '../store';
import { DispatchError, Runtime } from './runtime';
import { isSealedPayload, type PayloadVault } from './vault';

interface Notes {
  notes: Record<string, string>;
}

/** "secret.note.written" is private, sealed for whoever the note is about. */
const secretModule = defineModule({
  id: 'secret',
  eventTypes: {
    'secret.note.written': {
      verb: 'urn:wrote',
      validate: (p) => (typeof (p as { text?: unknown }).text === 'string' ? [] : ['text']),
      authorize: (e) => e.actor !== 'mallory',
      sealWith: (p) => `member:${(p as { about: string }).about}`,
    },
  },
  projections: [
    defineProjection<Notes>({
      name: 'notes',
      initial: () => ({ notes: {} }),
      apply: (s, e) => {
        const p = e.payload as { about: string; text: string };
        return { notes: { ...s.notes, [p.about]: p.text } };
      },
    }),
  ],
});

/** A device's keys: key references it can seal for, and key ids it can open. */
class TestVault implements PayloadVault {
  readonly keys = new Map<string, SymmetricKey>();
  constructor(private readonly refs: Map<string, SymmetricKey>) {}
  async seal(event: DomainEvent, ref: string) {
    const key = this.refs.get(ref);
    if (!key) throw new Error(`no key for ${ref}`);
    return seal(event.payload, key);
  }
  async open(_tenant: string, sealed: { keyId: string } & Parameters<typeof open>[0]) {
    const key = this.keys.get(sealed.keyId);
    return key ? open(sealed, key) : undefined;
  }
  hold(key: SymmetricKey) {
    this.keys.set(key.keyId, key);
  }
}

const note = (actor: string, about: string, text: string) => ({
  type: 'secret.note.written',
  actor,
  object: { kind: 'note', id: about },
  context: { tenant: 'acme', scope: { kind: 'tenant' as const } },
  payload: { about, text },
});

const notes = (r: Runtime) => r.state.get<Notes>('notes').notes;

describe('private payloads', () => {
  it('seals on dispatch; key holders project them, other devices keep them sealed', async () => {
    const sara = await generateSymmetricKey('k-sara');
    const store = new InMemoryEventStore();
    const teacherVault = new TestVault(new Map([['member:sara', sara]]));
    teacherVault.hold(sara);
    const teacher = new Runtime({ store, node: 't', vault: teacherVault }).use(secretModule);
    await teacher.start();
    await teacher.dispatch(note('tom', 'sara', 'late twice'));
    expect(notes(teacher)).toEqual({ sara: 'late twice' });
    expect(teacher.log()[0]).toMatchObject({
      status: 'applied',
      event: { payload: { text: 'late twice' } },
    });

    const [stored] = await store.all();
    expect(isSealedPayload(stored!.payload)).toBe(true);
    expect(JSON.stringify(stored)).not.toContain('late twice');

    // Another device on the same log, without the key
    const otherVault = new TestVault(new Map());
    const other = new Runtime({ store, node: 'o', vault: otherVault }).use(secretModule);
    await other.start();
    expect(notes(other)).toEqual({});
    expect(other.log()[0]?.status).toBe('sealed');

    // ... until the key reaches it
    otherVault.hold(sara);
    const before = other.version;
    await other.reopen();
    expect(other.version).toBeGreaterThan(before); // same log length, new state
    expect(notes(other)).toEqual({ sara: 'late twice' });
  });

  it('checks authors on the envelope and payloads once opened', async () => {
    const key = await generateSymmetricKey('k');
    const vault = new TestVault(new Map([['member:sara', key]]));
    vault.hold(key);
    const store = new InMemoryEventStore();
    const runtime = new Runtime({ store, node: 'n', vault }).use(secretModule);
    await runtime.start();
    await expect(runtime.dispatch(note('mallory', 'sara', 'x'))).rejects.toThrow('Not allowed');
    await expect(runtime.dispatch(note('tom', 'sara', 7 as never))).rejects.toThrow('Invalid');
    await expect(runtime.dispatch(note('tom', 'sam', 'x'))).rejects.toThrow(
      'no key for member:sam',
    );

    // Forged events from the wire: a payload left in clear, a sealed payload that is invalid
    const base = {
      verb: 'urn:wrote',
      actor: 'tom',
      object: { kind: 'note', id: 'sara' },
      time: new Date().toISOString(),
      context: { tenant: 'acme', scope: { kind: 'tenant' as const }, source: 'user' as const },
    };
    await store.append([
      {
        ...base,
        id: 'f1',
        type: 'secret.note.written',
        hlc: '000000000000001-000000-x',
        payload: { about: 'sara', text: 'clear' },
      },
      {
        ...base,
        id: 'f2',
        type: 'secret.note.written',
        hlc: '000000000000002-000000-x',
        payload: { sealed: await seal({ about: 'sara' }, key) },
      },
      {
        ...base,
        id: 'f3',
        type: 'secret.note.written',
        hlc: '000000000000003-000000-x',
        payload: { sealed: { v: 1, keyId: 'k', iv: 'AAAA', data: 'AAAA' } },
      },
    ]);
    await runtime.reopen();
    const status = Object.fromEntries(runtime.log().map((e) => [e.event.id, e.status]));
    expect(status).toEqual({ f1: 'rejected', f2: 'rejected', f3: 'sealed' });
  });

  it('refuses private events on a device without keys', async () => {
    const runtime = new Runtime({ store: new InMemoryEventStore(), node: 'n' }).use(secretModule);
    await runtime.start();
    await expect(runtime.dispatch(note('tom', 'sara', 'x'))).rejects.toThrow(DispatchError);
    const vault = new TestVault(new Map());
    expect(runtime.useVault(vault)).toBe(runtime);
  });
});
