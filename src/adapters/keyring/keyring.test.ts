import {
  defineModule,
  defineProjection,
  generateBoxKeyPair,
  Runtime,
  wrapFor,
  type EventDraft,
} from '@/core';
import { groupDrafts, groupsModule } from '@/modules/groups';
import { identityModule } from '@/modules/identity';
import { keyringDrafts, keyringModule, keyringOf, keyringPlan } from '@/modules/keyring';
import { tenancyDrafts, tenancyModule } from '@/modules/tenancy';
import { acme } from '@/modules/testing/org';
import { Keyring } from './Keyring';

/** A private record about a learner, and a staff-only one. */
const notesModule = defineModule({
  id: 'notes',
  eventTypes: {
    'notes.note.written': {
      verb: 'urn:wrote',
      sealWith: (p) => {
        const about = (p as { about?: string }).about;
        return about ? `member:${about}` : 'staff';
      },
    },
  },
  projections: [
    defineProjection<string[]>({
      name: 'notes',
      initial: () => [],
      apply: (s, e) =>
        e.type === 'notes.note.written' ? [...s, (e.payload as { text: string }).text] : s,
    }),
  ],
});

const note = (actor: string, text: string, about?: string): EventDraft => ({
  type: 'notes.note.written',
  actor,
  object: { kind: 'note', id: text },
  context: { tenant: 'acme', scope: { kind: 'tenant' } },
  payload: { text, ...(about ? { about } : {}) },
});

async function setup() {
  const h = await acme([groupsModule, keyringModule, notesModule]);
  /** One device per person, all on the same log (as after sync). */
  const devices = new Map<string, { runtime: Runtime; keyring: Keyring }>();
  const device = async (user: string) => {
    const settings = new Map<string, unknown>();
    const keyring = new Keyring({
      get: <T>(k: string) => settings.get(k) as T | undefined,
      set: async (k, v) => void settings.set(k, v),
    });
    const runtime = new Runtime({
      store: h.store,
      node: user,
      signerFor: (actor) => (actor === user ? h.keys.get(actor) : undefined),
      requireSignatures: true,
    });
    [identityModule, tenancyModule, groupsModule, keyringModule, notesModule].forEach((m) =>
      runtime.use(m),
    );
    keyring.attach(runtime);
    await runtime.start();
    devices.set(user, { runtime, keyring });
    return { runtime, keyring };
  };
  /** Every device catches up with the log, then does its key duties. */
  const settle = async (...users: string[]) => {
    for (const u of users) {
      const dev = devices.get(u)!;
      await dev.runtime.reopen();
      await dev.keyring.keep('acme', u);
    }
  };
  const notes = (user: string) => devices.get(user)!.runtime.state.get<string[]>('notes');
  return { h, device, settle, notes, devices };
}

describe('keyring', () => {
  it('lets staff read every record and a learner only their own', async () => {
    const { device, settle, notes, devices } = await setup();
    for (const u of ['tom', 'tina', 'sara', 'sam']) await device(u);
    await settle('tom', 'tina', 'sara', 'sam', 'tom', 'tina');

    const tom = devices.get('tom')!.runtime;
    await tom.dispatch(note('tom', 'sara was late', 'sara'));
    await tom.dispatch(note('tom', 'sam was absent', 'sam'));
    await tom.dispatch(note('tom', 'staff only'));
    await settle('tina', 'sara', 'sam');

    expect(notes('tom')).toEqual(['sara was late', 'sam was absent', 'staff only']);
    expect(notes('tina')).toEqual(['sara was late', 'sam was absent', 'staff only']);
    expect(notes('sara')).toEqual(['sara was late']);
    expect(notes('sam')).toEqual(['sam was absent']);
    const statuses = devices
      .get('sara')!
      .runtime.log()
      .filter((e) => e.event.type === 'notes.note.written')
      .map((e) => e.status);
    expect(statuses).toEqual(['applied', 'sealed', 'sealed']);

    // Learners cannot write records, nor read the staff key
    const sara = devices.get('sara')!;
    await expect(sara.runtime.dispatch(note('sara', 'x'))).rejects.toThrow('Only staff');
    expect(await sara.keyring.canRead('acme', 'staff')).toBe(false);
    expect(await sara.keyring.canRead('acme', 'member:sara')).toBe(true);
  });

  it('replaces keys when someone leaves the staff, and hands old ones to new staff', async () => {
    const { h, device, settle, notes, devices } = await setup();
    for (const u of ['tom', 'tina', 'sara']) await device(u);
    await settle('tom', 'tina', 'sara', 'tom', 'tina');
    const tom = devices.get('tom')!.runtime;
    await tom.dispatch(note('tom', 'before', 'sara'));
    await settle('tina');
    expect(notes('tina')).toEqual(['before']);
    const firstStaffKey = keyringOf(tom.state, 'acme').order[0];

    // Tina is no longer a teacher: the staff key she holds is replaced
    await h.runtime.dispatch(tenancyDrafts.setRoles('olga', 'acme', 'tina', ['student']));
    await settle('tom');
    const staffKeys = Object.values(keyringOf(tom.state, 'acme').keys).filter(
      (k) => k.purpose === 'staff',
    );
    expect(staffKeys).toHaveLength(2);
    await tom.dispatch(note('tom', 'after', 'sara'));
    await settle('tina', 'sara');
    expect(notes('tina')).toEqual(['before']); // what she already had, nothing new
    expect(notes('sara')).toEqual(['before', 'after']);

    // A new admin gets the old staff keys too, so older records stay readable
    await device('adam');
    await settle('adam', 'tom', 'adam');
    expect(notes('adam')).toEqual(['before', 'after']);
    expect(keyringOf(tom.state, 'acme').keys[firstStaffKey!]?.shares).toHaveProperty(
      Object.keys(keyringOf(tom.state, 'acme').boxes).find(
        (b) => keyringOf(tom.state, 'acme').boxes[b] === 'adam',
      )!,
    );
    expect(keyringPlan(tom.state, 'acme')).toEqual({ newStaffKey: false, shares: [] });
  });

  it("shares a group's records with its stats viewers, until they leave it", async () => {
    const { h, device, settle, notes, devices } = await setup();
    // Xena, an outside tutor, follows the blue group, where Sara learns and Sam does not
    await h.runtime.dispatch(groupDrafts.create('tom', 'acme', 'blue', 'Blue'));
    await h.runtime.dispatch(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
    await expect(
      h.runtime.dispatch(groupDrafts.addMember('tom', 'acme', 'blue', 'xena', 'viewer')),
    ).rejects.toThrow('Not allowed');
    await h.runtime.dispatch(groupDrafts.addMember('olga', 'acme', 'blue', 'xena', 'viewer'));
    for (const u of ['tom', 'sara', 'xena']) await device(u);
    await settle('tom', 'sara', 'xena', 'tom');
    const tom = devices.get('tom')!.runtime;
    await tom.dispatch(note('tom', 'sara was late', 'sara'));
    await tom.dispatch(note('tom', 'sam was absent', 'sam'));
    await settle('tom', 'xena');
    expect(notes('xena')).toEqual(['sara was late']);

    // Once she leaves the group, Sara's next records use a new key
    await h.runtime.dispatch(groupDrafts.removeMember('olga', 'acme', 'blue', 'xena'));
    await settle('tom');
    await tom.dispatch(note('tom', 'sara was absent', 'sara'));
    await settle('tom', 'sara', 'xena');
    expect(notes('xena')).toEqual(['sara was late']);
    expect(notes('sara')).toEqual(['sara was late', 'sara was absent']);
    expect(
      Object.values(keyringOf(tom.state, 'acme').keys).filter((k) => k.member === 'sara'),
    ).toHaveLength(2);
  });

  it('gives stats viewers of the organisation the staff key', async () => {
    const { h, device, settle, notes, devices } = await setup();
    await h.runtime.dispatch(tenancyDrafts.setRoles('olga', 'acme', 'sam', ['analyst']));
    for (const u of ['tom', 'sam']) await device(u);
    await settle('tom', 'sam', 'tom', 'sam');
    await devices.get('tom')!.runtime.dispatch(note('tom', 'sara was late', 'sara'));
    await settle('sam');
    expect(notes('sam')).toEqual(['sara was late']);
  });

  it('only lets staff share keys, and only with the right devices', async () => {
    const { h, device, settle, devices } = await setup();
    for (const u of ['tom', 'sara']) await device(u);
    await settle('tom', 'sara', 'tom');
    await h.runtime.reopen(); // the setup device catches up too
    const ring = keyringOf(h.runtime.state, 'acme');
    const [staffKeyId] = ring.order;
    const saraBox = Object.keys(ring.boxes).find((b) => ring.boxes[b] === 'sara')!;
    const wrapped = await wrapFor(saraBox, new Uint8Array(32));
    const tom = devices.get('tom')!.runtime;

    // A staff key never goes to a learner's device
    await expect(
      tom.dispatch(
        keyringDrafts.share('tom', 'acme', staffKeyId!, {
          purpose: 'staff',
          box: saraBox,
          wrapped,
        }),
      ),
    ).rejects.toThrow('Not allowed');
    // Learners share nothing
    const sara = devices.get('sara')!.runtime;
    await expect(
      sara.dispatch(
        keyringDrafts.share('sara', 'acme', 'k', {
          purpose: 'member',
          member: 'sara',
          box: saraBox,
          wrapped,
        }),
      ),
    ).rejects.toThrow('Not allowed');
    // A box is published once, by a member
    const { publicKey } = await generateBoxKeyPair();
    await expect(
      h.runtime.dispatch(keyringDrafts.publishBox('eve', 'acme', publicKey)),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.runtime.dispatch(keyringDrafts.publishBox('sam', 'acme', saraBox)),
    ).rejects.toThrow('Not allowed');
    // Malformed shares are refused
    await expect(
      tom.dispatch(keyringDrafts.share('tom', 'acme', 'k2', { purpose: 'staff' } as never)),
    ).rejects.toThrow('Invalid');
    await expect(
      tom.dispatch(
        keyringDrafts.share('tom', 'acme', 'k2', {
          purpose: 'staff',
          escrow: staffKeyId!,
          sealed: { v: 1, keyId: 'x', iv: 'a', data: 'b' },
        }),
      ),
    ).rejects.toThrow('only member keys are escrowed');
  });
});
