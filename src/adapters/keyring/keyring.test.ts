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
import {
  coachingPlan,
  currentCoachingKey,
  keyringDrafts,
  keyringModule,
  keyringOf,
  keyringPlan,
} from '@/modules/keyring';
import { tenancyDrafts, tenancyModule } from '@/modules/tenancy';
import { cyberTrainers, trainerOf, trainersDrafts, trainersModule } from '@/modules/trainers';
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

  it('gives every member a key of their own, so they can seal their own records', async () => {
    const { device, settle, notes, devices } = await setup();
    for (const u of ['tom', 'sara']) await device(u);
    const sara = devices.get('sara')!;
    // Before any staff device has been online, Sara has no key to seal with
    await settle('sara');
    expect(await sara.keyring.canRead('acme', 'member:sara')).toBe(false);
    await expect(sara.runtime.dispatch(note('sara', 'my week', 'sara'))).rejects.toThrow();

    await settle('tom', 'tom', 'sara');
    expect(await sara.keyring.canRead('acme', 'member:sara')).toBe(true);
    await sara.runtime.dispatch(note('sara', 'my week', 'sara'));
    await settle('tom');
    expect(notes('tom')).toEqual(['my week']);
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
    expect(keyringPlan(tom.state, 'acme')).toEqual({
      newStaffKey: false,
      newMemberKeys: [],
      shares: [],
    });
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

describe('keyring: coaching keys', () => {
  async function programme() {
    const h = await acme([groupsModule, keyringModule, trainersModule]);
    await h.runtime.dispatch(trainersDrafts.importFramework('olga', 'acme', cyberTrainers));
    await h.runtime.dispatch(trainersDrafts.enrol('olga', 'acme', 'tom', ['adam']));
    await h.runtime.dispatch(trainersDrafts.enrol('olga', 'acme', 'tina', []));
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
      [identityModule, tenancyModule, groupsModule, keyringModule, trainersModule].forEach((m) =>
        runtime.use(m),
      );
      keyring.attach(runtime);
      await runtime.start();
      devices.set(user, { runtime, keyring });
    };
    const settle = async (...users: string[]) => {
      for (const u of users) {
        const dev = devices.get(u)!;
        await dev.runtime.reopen();
        await dev.keyring.keep('acme', u);
      }
    };
    const weeks = (user: string) =>
      Object.keys(trainerOf(devices.get(user)!.runtime.state, 'acme', 'tom')?.log ?? {});
    const log = (week: string) =>
      devices
        .get('tom')!
        .runtime.dispatch(trainersDrafts.log('tom', 'acme', { week, teaching: 6, deliberate: 2 }));
    return { h, devices, device, settle, weeks, log };
  }

  it("keeps a trainer's records between the trainer, the coaches and the managers", async () => {
    const { devices, device, settle, weeks, log } = await programme();
    for (const u of ['tom', 'adam', 'olga', 'tina']) await device(u);
    await settle('tom', 'adam', 'olga', 'tina', 'tom');
    await log('2027-01-04');
    await settle('adam', 'olga', 'tina');
    expect(weeks('tom')).toEqual(['2027-01-04']);
    expect(weeks('adam')).toEqual(['2027-01-04']);
    expect(weeks('olga')).toEqual(['2027-01-04']);
    // Tina is staff and a trainer too, but not Tom's coach
    expect(weeks('tina')).toEqual([]);
    expect(await devices.get('tina')!.keyring.canRead('acme', 'coaching:tom')).toBe(false);
    expect(await devices.get('adam')!.keyring.canRead('acme', 'coaching:tom')).toBe(true);
    // Nor can she write in his file
    await expect(
      devices.get('tina')!.runtime.dispatch(
        trainersDrafts.observe('tina', 'acme', 'tom', {
          skill: 'S1',
          level: 1,
          audience: 'dev',
          date: '2027-01-05',
        }),
      ),
    ).rejects.toThrow('Only the trainer, their coaches and managers');
  });

  it('hands past records to a new coach, and changes key when a coach leaves', async () => {
    const { h, devices, device, settle, weeks, log } = await programme();
    // Adam coaches as a teacher: as an admin he would read every trainer's records
    await h.runtime.dispatch(tenancyDrafts.setRoles('olga', 'acme', 'adam', ['teacher']));
    for (const u of ['tom', 'adam', 'tina']) await device(u);
    await settle('tom', 'adam', 'tina');
    await log('2027-01-04');

    await h.runtime.dispatch(trainersDrafts.setCoaches('olga', 'acme', 'tom', ['tina']));
    await settle('tom', 'tina');
    expect(weeks('tina')).toEqual(['2027-01-04']);
    await log('2027-01-11');
    await settle('adam', 'tina');
    expect(weeks('adam')).toEqual(['2027-01-04']); // no longer his coach
    expect(weeks('tina')).toEqual(['2027-01-04', '2027-01-11']);
    const ring = keyringOf(devices.get('tom')!.runtime.state, 'acme');
    expect(Object.values(ring.keys).filter((k) => k.purpose === 'coaching')).toHaveLength(2);
    expect(currentCoachingKey(devices.get('tom')!.runtime.state, 'acme', 'tom')).toBeDefined();
    expect(coachingPlan(devices.get('tom')!.runtime.state, 'acme', 'tom')).toEqual([]);
  });

  it('only shares coaching keys between readers, and never in escrow', async () => {
    const { h, devices, device, settle, log } = await programme();
    for (const u of ['tom', 'tina']) await device(u);
    await settle('tom', 'tina', 'tom');
    await log('2027-01-04');
    await h.runtime.reopen();
    const ring = keyringOf(h.runtime.state, 'acme');
    const keyId = ring.order.find((id) => ring.keys[id]!.purpose === 'coaching')!;
    const tinaBox = Object.keys(ring.boxes).find((b) => ring.boxes[b] === 'tina')!;
    const wrapped = await wrapFor(tinaBox, new Uint8Array(32));
    const share = (actor: string, payload: Parameters<typeof keyringDrafts.share>[3]) =>
      devices.get(actor)!.runtime.dispatch(keyringDrafts.share(actor, 'acme', keyId, payload));
    await expect(
      share('tom', { purpose: 'coaching', member: 'tom', box: tinaBox, wrapped }),
    ).rejects.toThrow('Not allowed');
    await expect(
      share('tina', { purpose: 'coaching', member: 'tom', box: tinaBox, wrapped }),
    ).rejects.toThrow('Not allowed');
    await expect(
      share('tom', {
        purpose: 'coaching',
        member: 'tom',
        escrow: 'k',
        sealed: { v: 1, keyId: 'x', iv: 'a', data: 'b' },
      }),
    ).rejects.toThrow('only member keys are escrowed');
    await expect(
      share('tom', { purpose: 'coaching', box: tinaBox, wrapped } as never),
    ).rejects.toThrow('member');
  });
});
