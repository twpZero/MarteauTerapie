import { groupDrafts as g, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  accessDrafts as a,
  accessModule,
  canAccess,
  permissionOf,
  resourceOf,
  setPermissionDrafts,
  type Grant,
  type Permission,
} from '.';

const course = { kind: 'course', id: 'web-101' };

const setup = async () => {
  const h = await acme([groupsModule, accessModule]);
  await h.runtime.dispatch(g.create('tom', 'acme', 'blue', 'Blue team'));
  for (const u of ['sara', 'xena']) await h.runtime.dispatch(g.addMember('tom', 'acme', 'blue', u));
  await h.runtime.dispatch(a.register('tom', 'acme', course));
  const check = (user: string, p: Permission = 'view') =>
    canAccess(h.runtime.state, 'acme', user, course, p);
  return { ...h, check };
};

describe('access module', () => {
  it('restricts a new resource to its owner and admins', async () => {
    const { check } = await setup();
    expect(check('tom', 'edit')).toBe(true);
    expect(check('adam', 'edit')).toBe(true);
    expect(check('olga')).toBe(true);
    expect(check('tina')).toBe(false);
    expect(check('sara')).toBe(false);
    expect(check('eve')).toBe(false);
  });

  it('grants view to a whole group', async () => {
    const h = await setup();
    await h.runtime.dispatch(
      a.grant('tom', 'acme', course, { to: { kind: 'group', id: 'blue' }, permission: 'view' }),
    );
    expect(h.check('sara')).toBe(true);
    expect(h.check('xena')).toBe(true);
    expect(h.check('sara', 'edit')).toBe(false);
    expect(h.check('sam')).toBe(false); // not in the group
  });

  it('grants to the whole organisation or to one person', async () => {
    const h = await setup();
    await h.runtime.dispatch(
      a.grant('tom', 'acme', course, { to: { kind: 'user', id: 'xena' }, permission: 'review' }),
    );
    expect(h.check('xena', 'review')).toBe(true);
    expect(h.check('xena', 'edit')).toBe(false);
    expect(h.check('sam')).toBe(false);
    await h.runtime.dispatch(
      a.grant('tom', 'acme', course, { to: { kind: 'tenant' }, permission: 'view' }),
    );
    expect(h.check('sam')).toBe(true);
    expect(h.check('eve')).toBe(false); // not a member
  });

  it('applies revocation immediately', async () => {
    const h = await setup();
    const grant = { to: { kind: 'tenant' as const }, permission: 'view' as const };
    await h.runtime.dispatch(a.grant('tom', 'acme', course, grant));
    await h.runtime.dispatch(a.grant('tom', 'acme', course, grant)); // idempotent
    expect(resourceOf(h.runtime.state, 'acme', course)?.grants).toHaveLength(1);
    expect(h.check('xena')).toBe(true);
    await h.runtime.dispatch(a.revoke('tom', 'acme', course, grant));
    expect(h.check('sam')).toBe(false);
  });

  it('still reads the audience labels of older logs, and ignores them', async () => {
    const h = await setup();
    const legacy = { kind: 'course', id: 'old' };
    await h.runtime.dispatch({
      ...a.register('tom', 'acme', legacy),
      payload: { classification: 'internal' },
    });
    await h.runtime.dispatch({
      ...a.register('tom', 'acme', legacy),
      type: 'access.resource.classified',
      payload: { classification: 'external' },
    });
    await h.runtime.dispatch(
      a.grant('tom', 'acme', legacy, { to: { kind: 'tenant' }, permission: 'view' }),
    );
    expect(canAccess(h.runtime.state, 'acme', 'xena', legacy, 'view')).toBe(true);
    expect(resourceOf(h.runtime.state, 'acme', legacy)).not.toHaveProperty('classification');
    await expect(
      h.runtime.dispatch({
        ...a.register('tom', 'acme', { kind: 'course', id: 'x' }),
        payload: { classification: 'secret' },
      }),
    ).rejects.toThrow('classification is no longer used');
  });

  it('lets only authors register, and only owners or admins share', async () => {
    const h = await setup();
    await expect(
      h.runtime.dispatch(a.register('sara', 'acme', { kind: 'course', id: 'x' })),
    ).rejects.toThrow('Not allowed');
    await expect(h.runtime.dispatch(a.register('tina', 'acme', course))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.runtime.dispatch(
        a.grant('tina', 'acme', course, { to: { kind: 'tenant' }, permission: 'view' }),
      ),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.runtime.dispatch(
        a.grant(
          'tom',
          'acme',
          { kind: 'course', id: 'ghost' },
          { to: { kind: 'tenant' }, permission: 'view' },
        ),
      ),
    ).rejects.toThrow('Not allowed');
    await h.runtime.dispatch(
      a.grant('adam', 'acme', course, { to: { kind: 'user', id: 'tina' }, permission: 'edit' }),
    );
    expect(h.check('tina', 'edit')).toBe(true);
  });

  it('validates grants', async () => {
    const h = await setup();
    await expect(
      h.runtime.dispatch(
        a.grant('tom', 'acme', course, {
          to: { kind: 'planet' } as never,
          permission: 'own' as never,
        }),
      ),
    ).rejects.toThrow(/permission must be.*to must be/);
    await expect(h.runtime.dispatch(a.grant('tom', 'acme', course, {} as never))).rejects.toThrow(
      'to must be',
    );
  });

  it('exposes access checks to rules', async () => {
    const h = await setup();
    const q = {
      query: 'access.can',
      args: { tenant: 'acme', user: 'tom', kind: 'course', id: 'web-101' },
      eq: true,
    };
    expect(
      h.runtime.rules.validate({
        id: 'r',
        when: { type: 'x' },
        if: q,
        then: [{ type: 'x', object: course }],
      }),
    ).toEqual([]);
    await h.runtime.setRule({
      id: 'notify',
      when: { type: 'access.grant.given' },
      if: q,
      then: [
        {
          type: 'access.grant.given',
          object: course,
          payload: { to: { kind: 'user', id: 'sam' }, permission: 'view' },
        },
      ],
    });
    await h.runtime.dispatch(
      a.grant('tom', 'acme', course, { to: { kind: 'tenant' }, permission: 'review' }),
    );
    expect(h.check('sam', 'view')).toBe(true);
    expect(resourceOf(h.runtime.state, 'acme', course)?.grants).toContainEqual({
      to: { kind: 'user', id: 'sam' },
      permission: 'view',
    });
  });
});

describe('access: one permission per grantee', () => {
  const resource = {
    ref: { kind: 'course', id: 'web' },
    tenant: 'acme',
    owner: 'tom',
    grants: [
      { to: { kind: 'group' as const, id: 'blue' }, permission: 'view' as const },
      { to: { kind: 'group' as const, id: 'blue' }, permission: 'edit' as const },
      { to: { kind: 'tenant' as const }, permission: 'view' as const },
    ],
  };
  const blue = { kind: 'group' as const, id: 'blue' };

  it('reads the strongest permission', () => {
    expect(permissionOf(resource, blue)).toBe('edit');
    expect(permissionOf(resource, { kind: 'tenant' })).toBe('view');
    expect(permissionOf(resource, { kind: 'group', id: 'red' })).toBeUndefined();
  });

  it('sets exactly one permission, or none', () => {
    const kinds = (permission?: Permission) =>
      setPermissionDrafts('tom', resource, blue, permission).map(
        (d) => `${d.type}:${(d.payload as Grant).permission}`,
      );
    expect(kinds('review')).toEqual([
      'access.grant.revoked:view',
      'access.grant.revoked:edit',
      'access.grant.given:review',
    ]);
    expect(kinds('edit')).toEqual(['access.grant.revoked:view']);
    expect(kinds(undefined)).toEqual(['access.grant.revoked:view', 'access.grant.revoked:edit']);
    expect(setPermissionDrafts('tom', resource, { kind: 'tenant' }, 'view')).toEqual([]);
  });
});
