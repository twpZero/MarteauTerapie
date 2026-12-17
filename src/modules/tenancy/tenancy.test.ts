import { generateSigningIdentity, generateSymmetricKey, open, seal } from '@/core';
import { harness } from '../testing/harness';
import { acme } from '../testing/org';
import { GLOBAL_TENANT, identityOf, recoveriesOf, registerUser, updateProfile } from '../identity';
import {
  can,
  claimHash,
  guestOf,
  legalNameOf,
  memberOf,
  tenancyDrafts as d,
  tenancyModule,
  tenancyOf,
  tenantsOf,
} from '.';

async function setup() {
  const h = await harness([tenancyModule]);
  await h.user('olga'); // owner
  await h.user('adam'); // admin
  await h.user('tom'); // teacher
  await h.user('sara'); // student
  await h.user('eve'); // outsider
  const run = h.runtime;
  await run.dispatch(d.create('olga', 'acme', 'ACME Academy'));
  await run.dispatch(d.invite('olga', 'acme', { code: 'admin-code-1', roles: ['admin'] }));
  await run.dispatch(d.join('adam', 'acme', 'admin-code-1'));
  await run.dispatch(d.invite('adam', 'acme', { code: 'teacher-code', roles: ['teacher'] }));
  await run.dispatch(d.join('tom', 'acme', 'teacher-code'));
  await run.dispatch(
    d.invite('tom', 'acme', {
      code: 'student-code',
      roles: ['student'],
      maxUses: 2,
    }),
  );
  await run.dispatch(d.join('sara', 'acme', 'student-code'));
  return h;
}

describe('tenancy module', () => {
  it('creates an organisation with its creator as owner', async () => {
    const h = await setup();
    const acme = tenancyOf(h.runtime.state).tenants.acme!;
    expect(acme.name).toBe('ACME Academy');
    expect(acme.members.olga).toMatchObject({ roles: ['owner'] });
    expect(memberOf(h.runtime.state, 'acme', 'tom')?.roles).toEqual(['teacher']);
    expect(memberOf(h.runtime.state, 'acme', 'sara')).toMatchObject({
      roles: ['student'],
    });
    expect(tenantsOf(h.runtime.state, 'sara').map((t) => t.id)).toEqual(['acme']);
    expect(tenantsOf(h.runtime.state, 'eve')).toEqual([]);
  });

  it('checks capabilities by role', async () => {
    const h = await setup();
    const s = h.runtime.state;
    expect(can(s, 'acme', 'adam', 'tenant.manage')).toBe(true);
    expect(can(s, 'acme', 'tom', 'tenant.manage')).toBe(false);
    expect(can(s, 'acme', 'tom', 'groups.manage')).toBe(true);
    expect(can(s, 'acme', 'sara', 'content.author')).toBe(false);
    expect(can(s, 'acme', 'eve', 'groups.manage')).toBe(false);
  });

  it('refuses bad organisation ids, duplicates and bad names', async () => {
    const h = await setup();
    await expect(h.runtime.dispatch(d.create('eve', GLOBAL_TENANT, 'X'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.runtime.dispatch(d.create('eve', 'acme', 'Steal'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.runtime.dispatch(d.create('eve', 'evil', ' '))).rejects.toThrow(
      'name is required',
    );
    await expect(h.runtime.dispatch(d.create('eve', 'evil', 'x'.repeat(81)))).rejects.toThrow(
      'at most 80',
    );
  });

  it('only lets managers rename', async () => {
    const h = await setup();
    await expect(h.runtime.dispatch(d.rename('tom', 'acme', 'Mine'))).rejects.toThrow(
      'Not allowed',
    );
    await h.runtime.dispatch(d.rename('adam', 'acme', 'ACME Cyber Academy'));
    expect(tenancyOf(h.runtime.state).tenants.acme?.name).toBe('ACME Cyber Academy');
  });

  it('keeps outsiders out of the organisation', async () => {
    const h = await setup();
    await expect(h.runtime.dispatch(d.rename('eve', 'acme', 'x'))).rejects.toThrow(
      'eve is not a member',
    );
    await expect(h.runtime.dispatch(d.rename('eve', 'nowhere', 'x'))).rejects.toThrow(
      'unknown organisation nowhere',
    );
  });

  describe('invites', () => {
    it('lets teachers invite students only', async () => {
      const h = await setup();
      await expect(
        h.runtime.dispatch(
          d.invite('tom', 'acme', {
            code: 'sneaky-teacher',
            roles: ['teacher'],
          }),
        ),
      ).rejects.toThrow('Not allowed');
      await expect(
        h.runtime.dispatch(
          d.invite('sara', 'acme', {
            code: 'student-made',
            roles: ['student'],
          }),
        ),
      ).rejects.toThrow('Not allowed');
    });

    it('validates invite payloads', async () => {
      const h = await setup();
      await expect(
        h.runtime.dispatch(
          d.invite('olga', 'acme', {
            code: 'short',
            roles: ['owner'],
            maxUses: 0,
          }),
        ),
      ).rejects.toThrow(/code must be.*owner cannot.*maxUses/);
      await expect(
        h.runtime.dispatch(d.invite('olga', 'acme', { code: 'empty-roles', roles: [] })),
      ).rejects.toThrow('roles must be');
      await expect(
        h.runtime.dispatch(
          d.invite('olga', 'acme', {
            code: 'teacher-code',
            roles: ['student'],
          }),
        ),
      ).rejects.toThrow('Not allowed'); // code already used
    });

    it('enforces uses, revocation and expiry', async () => {
      const h = await setup();
      await h.user('sam');
      await h.user('zoe');
      await h.runtime.dispatch(d.join('sam', 'acme', 'student-code')); // 2nd and last use
      await expect(h.runtime.dispatch(d.join('zoe', 'acme', 'student-code'))).rejects.toThrow(
        'Not allowed',
      );

      await h.runtime.dispatch(
        d.invite('olga', 'acme', {
          code: 'revoked-code',
          roles: ['student'],
        }),
      );
      await h.runtime.dispatch(d.revokeInvite('olga', 'acme', 'revoked-code'));
      await expect(h.runtime.dispatch(d.join('zoe', 'acme', 'revoked-code'))).rejects.toThrow(
        'Not allowed',
      );

      const soon = new Date(Date.UTC(2026, 0, 2)).toISOString();
      await h.runtime.dispatch(
        d.invite('olga', 'acme', {
          code: 'expiring-code',
          roles: ['student'],
          expiresAt: soon,
        }),
      );
      h.advance(2 * 24 * 3600 * 1000);
      await expect(h.runtime.dispatch(d.join('zoe', 'acme', 'expiring-code'))).rejects.toThrow(
        'Not allowed',
      );
      await expect(h.runtime.dispatch(d.join('zoe', 'acme', 'no-such-code'))).rejects.toThrow(
        'Not allowed',
      );
      await expect(
        h.runtime.dispatch({ ...d.join('zoe', 'acme', 'x'), payload: {} }),
      ).rejects.toThrow('code is required');
    });

    it('lets only the creator or a manager revoke', async () => {
      const h = await setup();
      await h.runtime.dispatch(
        d.invite('tom', 'acme', {
          code: 'tom-invite',
          roles: ['student'],
        }),
      );
      await expect(
        h.runtime.dispatch(d.revokeInvite('sara', 'acme', 'tom-invite')),
      ).rejects.toThrow('Not allowed');
      await expect(
        h.runtime.dispatch(d.revokeInvite('tom', 'acme', 'ghost-invite')),
      ).rejects.toThrow('Not allowed');
      await h.runtime.dispatch(d.revokeInvite('tom', 'acme', 'tom-invite'));
      expect(tenancyOf(h.runtime.state).tenants.acme?.invites['tom-invite']?.revoked).toBe(true);
    });

    it('refuses joining twice', async () => {
      const h = await setup();
      await expect(h.runtime.dispatch(d.join('sara', 'acme', 'student-code'))).rejects.toThrow(
        'Not allowed',
      );
    });
  });

  describe('roles and membership', () => {
    it('lets managers change roles but keeps owner changes to owners', async () => {
      const h = await setup();
      await h.runtime.dispatch(d.setRoles('adam', 'acme', 'sara', ['student', 'teacher']));
      expect(memberOf(h.runtime.state, 'acme', 'sara')?.roles).toEqual(['student', 'teacher']);
      await expect(
        h.runtime.dispatch(d.setRoles('adam', 'acme', 'tom', ['owner'])),
      ).rejects.toThrow('Not allowed');
      await expect(
        h.runtime.dispatch(d.setRoles('tom', 'acme', 'sara', ['admin'])),
      ).rejects.toThrow('Not allowed');
      await expect(
        h.runtime.dispatch(d.setRoles('adam', 'acme', 'eve', ['student'])),
      ).rejects.toThrow('Not allowed');
      await expect(
        h.runtime.dispatch(d.setRoles('adam', 'acme', 'tom', ['wizard' as never])),
      ).rejects.toThrow('roles must be');
      await h.runtime.dispatch(d.setRoles('olga', 'acme', 'adam', ['admin', 'owner']));
      expect(memberOf(h.runtime.state, 'acme', 'adam')?.roles).toContain('owner');
    });

    it('always keeps at least one owner', async () => {
      const h = await setup();
      await expect(
        h.runtime.dispatch(d.setRoles('olga', 'acme', 'olga', ['admin'])),
      ).rejects.toThrow('Not allowed');
      await expect(h.runtime.dispatch(d.remove('olga', 'acme', 'olga'))).rejects.toThrow(
        'Not allowed',
      );
      await h.runtime.dispatch(d.setRoles('olga', 'acme', 'adam', ['owner']));
      await expect(h.runtime.dispatch(d.remove('tom', 'acme', 'adam'))).rejects.toThrow(
        'Not allowed',
      );
      await h.runtime.dispatch(d.setRoles('adam', 'acme', 'olga', ['teacher']));
      expect(memberOf(h.runtime.state, 'acme', 'olga')?.roles).toEqual(['teacher']);
    });

    it('lets an owner remove another owner, but not an admin', async () => {
      const h = await setup();
      await h.user('otto');
      await h.runtime.dispatch(
        d.invite('olga', 'acme', {
          code: 'otto-invite',
          roles: ['teacher'],
        }),
      );
      await h.runtime.dispatch(d.join('otto', 'acme', 'otto-invite'));
      await h.runtime.dispatch(d.setRoles('olga', 'acme', 'otto', ['owner']));
      await expect(h.runtime.dispatch(d.remove('adam', 'acme', 'otto'))).rejects.toThrow(
        'Not allowed',
      );
      await h.runtime.dispatch(d.remove('olga', 'acme', 'otto'));
      expect(memberOf(h.runtime.state, 'acme', 'otto')).toBeUndefined();
    });

    it('lets members leave and managers remove', async () => {
      const h = await setup();
      await expect(h.runtime.dispatch(d.remove('sara', 'acme', 'tom'))).rejects.toThrow(
        'Not allowed',
      );
      await h.runtime.dispatch(d.remove('sara', 'acme', 'sara'));
      await h.runtime.dispatch(d.remove('adam', 'acme', 'tom'));
      await expect(h.runtime.dispatch(d.remove('adam', 'acme', 'tom'))).rejects.toThrow(
        'Not allowed',
      );
      expect(Object.keys(tenancyOf(h.runtime.state).tenants.acme!.members).sort()).toEqual([
        'adam',
        'olga',
      ]);
    });

    it('still reads the affiliations of older logs, and ignores them', async () => {
      const h = await setup();
      const old = (affiliation: string, actor = 'adam') =>
        h.runtime.dispatch({
          ...d.setRoles(actor, 'acme', 'sara', ['student']),
          type: 'tenancy.member.affiliationChanged',
          payload: { affiliation },
        });
      await old('external');
      expect(memberOf(h.runtime.state, 'acme', 'sara')).not.toHaveProperty('affiliation');
      await expect(old('internal', 'tom')).rejects.toThrow('Not allowed');
      await expect(old('alien')).rejects.toThrow('affiliation is no longer used');
      await h.runtime.dispatch({
        ...d.invite('olga', 'acme', { code: 'legacy-invite', roles: ['student'] }),
        payload: { code: 'legacy-invite', roles: ['student'], maxUses: 1, affiliation: 'internal' },
      });
      expect(tenancyOf(h.runtime.state).tenants.acme!.invites['legacy-invite']).not.toHaveProperty(
        'affiliation',
      );
    });
  });

  it('answers hasRole for rules', async () => {
    const h = await setup();
    const rule = {
      id: 'teachers-only',
      when: { type: 'tenancy.tenant.renamed', 'payload.name': 'By admin' },
      if: {
        query: 'tenancy.hasRole',
        args: { tenant: '{{event.context.tenant}}', user: '{{event.actor}}', role: 'admin' },
        eq: true,
      },
      then: [
        {
          type: 'tenancy.tenant.renamed',
          object: { kind: 'tenant', id: 'acme' },
          payload: { name: 'Renamed by rule' },
        },
      ],
    };
    await h.runtime.setRule(rule);
    await h.runtime.dispatch(d.rename('adam', 'acme', 'By admin'));
    expect(tenancyOf(h.runtime.state).tenants.acme?.name).toBe('Renamed by rule');
  });
});

describe('tenancy: account recovery', () => {
  it('lets an administrator give a member a new device, and logs it', async () => {
    const h = await acme();
    const phone = await generateSigningIdentity();
    const recover = (actor: string, user: string, key = phone.publicKey) =>
      h.runtime.dispatch(d.recover(actor, 'acme', user, key));
    await expect(recover('tom', 'sara')).rejects.toThrow('Not allowed');
    await expect(recover('adam', 'adam')).rejects.toThrow('Not allowed');
    await expect(recover('adam', 'olga')).rejects.toThrow('Not allowed');
    await expect(recover('adam', 'ghost')).rejects.toThrow('Not allowed');
    const sara = identityOf(h.runtime.state).users.sara!;
    await expect(recover('adam', 'sara', sara.keys[0])).rejects.toThrow('Not allowed');
    await expect(
      h.runtime.dispatch({ ...d.recover('adam', 'acme', 'sara', 'k'), payload: {} }),
    ).rejects.toThrow('publicKey is required');

    await recover('adam', 'sara');
    expect(identityOf(h.runtime.state).keyOwner[phone.publicKey]).toBe('sara');
    expect(recoveriesOf(h.runtime.state, ['sara'])).toMatchObject([
      { user: 'sara', via: 'admin', by: 'adam', tenant: 'acme', publicKey: phone.publicKey },
    ]);
    // The new device acts as Sara
    h.keys.set('sara', phone);
    await h.runtime.dispatch(updateProfile('sara', 'Sara M.'));
    // Owners recover owners
    const laptop = await generateSigningIdentity();
    await recover('olga', 'adam', laptop.publicKey);
  });
});

describe('tenancy: attendees without an account', () => {
  it('keeps an id for an attendee, that only their claim code takes over', async () => {
    const h = await acme();
    const add = (actor: string, id: string, code = 'claim-code-1234') =>
      h.runtime.dispatch(d.addGuest(actor, 'acme', id, { name: ' Gary Guest ', code }));
    await expect(add('sara', 'guest-1')).rejects.toThrow('Not allowed');
    await expect(add('tom', 'sara')).rejects.toThrow('Not allowed');
    await expect(
      h.runtime.dispatch({
        ...d.addGuest('tom', 'acme', 'guest-1', { name: '', code: 'x' }),
        payload: { name: ' ', affiliation: 'nowhere', claimHash: 'abc' },
      }),
    ).rejects.toThrow('name is required');
    await add('tom', 'guest-1');
    expect(memberOf(h.runtime.state, 'acme', 'guest-1')).toMatchObject({
      roles: ['student'],
      guest: { name: 'Gary Guest', claimHash: claimHash('claim-code-1234'), by: 'tom' },
    });
    expect(JSON.stringify(h.runtime.log())).not.toContain('claim-code-1234');
    expect(guestOf(h.runtime.state, 'guest-1')?.tenant).toBe('acme');
    await expect(add('tom', 'guest-1')).rejects.toThrow('Not allowed');

    // Nobody else can take the id, with or without a wrong code
    const squatter = await generateSigningIdentity();
    h.keys.set('guest-1', squatter);
    await expect(
      h.runtime.dispatch(registerUser('guest-1', 'Mallory', squatter.publicKey)),
    ).rejects.toThrow('kept for an attendee');
    await expect(
      h.runtime.dispatch(
        registerUser('guest-1', 'Mallory', squatter.publicKey, { tenant: 'acme', code: 'nope' }),
      ),
    ).rejects.toThrow('kept for an attendee');
    await expect(
      h.runtime.dispatch({
        ...registerUser('guest-1', 'Gary', squatter.publicKey),
        payload: { displayName: 'Gary', publicKey: squatter.publicKey, claim: { tenant: 3 } },
      }),
    ).rejects.toThrow('claim needs an organisation and a code');

    // A new link retires the old code
    await expect(
      h.runtime.dispatch(d.relinkGuest('sara', 'acme', 'guest-1', 'second-code-5678')),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.runtime.dispatch(d.relinkGuest('tom', 'acme', 'sara', 'second-code-5678')),
    ).rejects.toThrow('Not allowed');
    await h.runtime.dispatch(d.relinkGuest('tom', 'acme', 'guest-1', 'second-code-5678'));
    await expect(
      h.runtime.dispatch(
        registerUser('guest-1', 'Gary', squatter.publicKey, {
          tenant: 'acme',
          code: 'claim-code-1234',
        }),
      ),
    ).rejects.toThrow('kept for an attendee');
    // The claim can't be written by hand
    await expect(
      h.runtime.dispatch({
        type: 'tenancy.guest.claimed',
        actor: 'tom',
        object: { kind: 'user', id: 'guest-1' },
        context: { tenant: 'acme', scope: { kind: 'tenant' } },
      }),
    ).rejects.toThrow('Not allowed');

    const gary = await generateSigningIdentity();
    h.keys.set('guest-1', gary);
    await h.runtime.dispatch(
      registerUser('guest-1', 'Gary', gary.publicKey, { tenant: 'acme', code: 'second-code-5678' }),
    );
    expect(memberOf(h.runtime.state, 'acme', 'guest-1')?.guest).toBeUndefined();
    expect(memberOf(h.runtime.state, 'acme', 'guest-1')?.roles).toEqual(['student']);
    expect(guestOf(h.runtime.state, 'guest-1')).toBeUndefined();
    await h.runtime.dispatch(updateProfile('guest-1', 'Gary G.'));
  });

  it('removes an attendee like any member', async () => {
    const h = await acme();
    await h.runtime.dispatch(
      d.addGuest('tom', 'acme', 'guest-2', {
        name: 'Gina',
        code: 'c0de-c0de',
      }),
    );
    expect(memberOf(h.runtime.state, 'acme', 'guest-2')?.guest?.name).toBe('Gina');
    // Removing a guest works like removing any member
    await h.runtime.dispatch(d.remove('adam', 'acme', 'guest-2'));
    expect(memberOf(h.runtime.state, 'acme', 'guest-2')).toBeUndefined();
  });
});

describe('tenancy: legal name', () => {
  async function sealed() {
    const h = await acme();
    const key = await generateSymmetricKey('k');
    const refs: string[] = [];
    h.runtime.useVault({
      seal: async (event, ref) => {
        refs.push(ref);
        return seal(event.payload, key);
      },
      open: async (_tenant, box) => open(box, key),
    });
    return { ...h, refs };
  }

  it('is sealed with the member key, set by the person or staff who invite', async () => {
    const h = await sealed();
    await h.runtime.dispatch(d.setLegalName('sara', 'acme', 'sara', '  Sara Martin '));
    expect(legalNameOf(h.runtime.state, 'acme', 'sara')).toBe('Sara Martin');
    expect(h.refs).toEqual(['member:sara']);
    const stored = h.runtime.log().find((e) => e.event.type === 'tenancy.member.legalNameSet')!;
    expect(JSON.stringify(await h.store.all())).not.toContain('Sara Martin');
    expect(stored.status).toBe('applied');

    // Staff who invite may write it for someone, e.g. an attendee without an account
    await h.runtime.dispatch(d.setLegalName('tom', 'acme', 'sam', 'Samuel Durand'));
    expect(legalNameOf(h.runtime.state, 'acme', 'sam')).toBe('Samuel Durand');
    await expect(
      h.runtime.dispatch(d.setLegalName('xena', 'acme', 'sara', 'Someone else')),
    ).rejects.toThrow('Not allowed');
    await expect(h.runtime.dispatch(d.setLegalName('tom', 'acme', 'eve', 'Eve'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.runtime.dispatch(d.setLegalName('sara', 'acme', 'sara', 'x'.repeat(121))),
    ).rejects.toThrow('at most 120');

    // An empty name forgets it
    await h.runtime.dispatch(d.setLegalName('sara', 'acme', 'sara', ' '));
    expect(memberOf(h.runtime.state, 'acme', 'sara')).not.toHaveProperty('legalName');
  });
});
