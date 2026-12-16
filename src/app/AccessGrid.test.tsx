import { screen, waitFor, within } from '@testing-library/react';
import { permissionOf, resourceOf } from '@/modules/access';
import { catalogDrafts as c } from '@/modules/catalog';
import { groupsState } from '@/modules/groups';
import { tenancyDrafts, tenancyOf } from '@/modules/tenancy';
import { acmeWith, createGroup, startApp } from './testing/journey';

describe('who can access what', () => {
  it('grants courses one cell at a time or several rows at once', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await createGroup(user, 'Red team', ['Sara']);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenancyOf(runtime.state).tenants[tenant]!.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => m.userId !== tom)!.userId;
    const team = Object.values(groupsState(runtime.state).groups)[0]!.id;
    for (const [id, title] of [
      ['web', 'Web basics'],
      ['net', 'Network basics'],
    ] as const)
      await runtime.dispatch(
        c.createCourse(tom, tenant, id, { title, classification: 'internal' }),
      );
    const held = (id: string, to: Parameters<typeof permissionOf>[1]) =>
      permissionOf(resourceOf(runtime.state, tenant, { kind: 'course', id })!, to);

    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(await screen.findByRole('link', { name: 'Who can access what' }));
    await screen.findByRole('heading', { name: 'Who can access what', level: 1 });

    // One cell
    await user.selectOptions(screen.getByLabelText('Everyone on Web basics'), 'View');
    await waitFor(() => expect(held('web', { kind: 'tenant' })).toBe('view'));
    await user.selectOptions(screen.getByLabelText('Everyone on Web basics'), 'Edit');
    await waitFor(() => expect(held('web', { kind: 'tenant' })).toBe('edit'));
    await user.selectOptions(screen.getByLabelText('Everyone on Web basics'), '—');
    await waitFor(() => expect(held('web', { kind: 'tenant' })).toBeUndefined());

    // Both rows at once, for the group
    await user.click(screen.getByLabelText('Select all'));
    const bulk = screen.getByRole('form', { name: 'Change the selected rows' });
    expect(within(bulk).getByText('2 selected')).toBeInTheDocument();
    await user.selectOptions(within(bulk).getByLabelText('For'), 'Red team');
    await user.selectOptions(within(bulk).getByLabelText('Permission'), 'Review');
    await user.click(within(bulk).getByRole('button', { name: 'Apply' }));
    await waitFor(() => {
      expect(held('web', { kind: 'group', id: team })).toBe('review');
      expect(held('net', { kind: 'group', id: team })).toBe('review');
    });

    // Sara is external: an internal course does not reach her through the group
    await runtime.dispatch(tenancyDrafts.setAffiliation(tom, tenant, sara, 'external'));
    expect((await screen.findAllByText(/This group has external members/)).length).toBeGreaterThan(
      0,
    );
    await user.selectOptions(within(bulk).getByLabelText('Audience'), 'External');
    await user.click(within(bulk).getByRole('button', { name: 'Set the audience' }));
    await waitFor(() =>
      expect(screen.queryAllByText(/This group has external members/)).toHaveLength(0),
    );
    expect(resourceOf(runtime.state, tenant, { kind: 'course', id: 'net' })!.classification).toBe(
      'external',
    );
  });
});
