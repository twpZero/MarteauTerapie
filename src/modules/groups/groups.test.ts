import { acme } from '../testing/org';
import { groupDrafts as g, groupsModule, groupsOf, groupsState } from '.';

const setup = async () => {
  const h = await acme([groupsModule]);
  await h.runtime.dispatch(g.create('tom', 'acme', 'blue', 'Blue team', 'Defenders'));
  await h.runtime.dispatch(g.addMember('tom', 'acme', 'blue', 'sara'));
  return h;
};

describe('groups module', () => {
  it('creates groups managed by their creator', async () => {
    const h = await setup();
    expect(groupsState(h.runtime.state).groups.blue).toMatchObject({
      name: 'Blue team',
      description: 'Defenders',
      tenant: 'acme',
      members: { tom: 'manager', sara: 'member' },
    });
    expect(groupsOf(h.runtime.state, 'acme', 'sara').map((x) => x.id)).toEqual(['blue']);
  });

  it('lets only teachers and managers create groups', async () => {
    const h = await setup();
    await expect(h.runtime.dispatch(g.create('sara', 'acme', 'red', 'Red'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.runtime.dispatch(g.create('tina', 'acme', 'blue', 'Dup'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(h.runtime.dispatch(g.create('tina', 'acme', 'red', ' '))).rejects.toThrow(
      'name is required',
    );
    await expect(
      h.runtime.dispatch(g.create('tina', 'acme', 'red', 'x'.repeat(81))),
    ).rejects.toThrow('at most 80');
    await expect(
      h.runtime.dispatch({
        ...g.create('tina', 'acme', 'red', 'Red'),
        payload: { name: 'Red', description: 5 },
      }),
    ).rejects.toThrow('description');
  });

  it('lets group managers and admins manage members, but not other teachers', async () => {
    const h = await setup();
    await expect(h.runtime.dispatch(g.addMember('tina', 'acme', 'blue', 'sam'))).rejects.toThrow(
      'Not allowed',
    );
    await h.runtime.dispatch(g.addMember('adam', 'acme', 'blue', 'sam'));
    await h.runtime.dispatch(g.addMember('tom', 'acme', 'blue', 'tina', 'manager'));
    await h.runtime.dispatch(g.addMember('tina', 'acme', 'blue', 'xena'));
    await expect(h.runtime.dispatch(g.addMember('tom', 'acme', 'blue', 'eve'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.runtime.dispatch({
        ...g.addMember('tom', 'acme', 'blue', 'sam'),
        payload: { role: 'boss' },
      }),
    ).rejects.toThrow(/userId is required.*role must be/);
    expect(Object.keys(groupsState(h.runtime.state).groups.blue!.members)).toHaveLength(5);
  });

  it('lets members leave and managers remove', async () => {
    const h = await setup();
    await h.runtime.dispatch(g.addMember('tom', 'acme', 'blue', 'sam'));
    await expect(h.runtime.dispatch(g.removeMember('sara', 'acme', 'blue', 'sam'))).rejects.toThrow(
      'Not allowed',
    );
    await h.runtime.dispatch(g.removeMember('sara', 'acme', 'blue', 'sara'));
    await h.runtime.dispatch(g.removeMember('tom', 'acme', 'blue', 'sam'));
    await expect(h.runtime.dispatch(g.removeMember('tom', 'acme', 'blue', 'sam'))).rejects.toThrow(
      'Not allowed',
    );
    expect(groupsState(h.runtime.state).groups.blue?.members).toEqual({ tom: 'manager' });
  });

  it('updates and archives groups; archived groups are frozen and hidden', async () => {
    const h = await setup();
    await h.runtime.dispatch(g.update('tom', 'acme', 'blue', 'Blue team 2026'));
    expect(groupsState(h.runtime.state).groups.blue).toMatchObject({
      name: 'Blue team 2026',
      description: 'Defenders',
    });
    await h.runtime.dispatch(g.update('tom', 'acme', 'blue', 'Blue', 'New desc'));
    expect(groupsState(h.runtime.state).groups.blue?.description).toBe('New desc');
    await expect(h.runtime.dispatch(g.archive('sara', 'acme', 'blue'))).rejects.toThrow(
      'Not allowed',
    );
    await h.runtime.dispatch(g.archive('tom', 'acme', 'blue'));
    expect(groupsOf(h.runtime.state, 'acme', 'sara')).toEqual([]);
    await expect(h.runtime.dispatch(g.addMember('tom', 'acme', 'blue', 'sam'))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.runtime.dispatch(g.removeMember('sara', 'acme', 'blue', 'sara')),
    ).rejects.toThrow('Not allowed');
  });

  it('does not let another organisation touch the group', async () => {
    const h = await setup();
    const { tenancyDrafts } = await import('../tenancy');
    await h.runtime.dispatch(tenancyDrafts.create('eve', 'evil', 'Evil Corp'));
    await expect(h.runtime.dispatch(g.archive('eve', 'evil', 'blue'))).rejects.toThrow(
      'Not allowed',
    );
  });

  it('answers membership queries for rules', async () => {
    const h = await setup();
    expect(
      h.runtime.rules.validate({
        id: 'r',
        when: { type: 'x' },
        if: {
          all: [
            { query: 'groups.isMember', eq: true },
            { query: 'groups.size', gte: 1 },
          ],
        },
        then: [{ type: 'x', object: { kind: 'k', id: 'i' } }],
      }),
    ).toEqual([]);
  });
});
