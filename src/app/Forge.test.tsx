import { screen, within } from '@testing-library/react';
import { competencyDrafts as d, ecsfItemId } from '@/modules/competency';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, importFrameworks, startApp, switchTo } from './testing/journey';

describe('skill forge', () => {
  it('shows the branches as tiles, lit as they are earned', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);

    window.location.hash = '#/competencies/forge';
    expect(await screen.findByText(/No branches yet/)).toBeInTheDocument();

    await importFrameworks(user);
    const members = Object.values(Object.values(tenancyOf(runtime.state).tenants)[0]!.members);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => m.userId !== tom)!.userId;
    await runtime.dispatch(
      d.grant(tom, tenant, ecsfItemId('knowledge', 'Cyber threats'), sara, { level: 3 }),
    );
    await switchTo(user, 'Sara');

    await user.click(screen.getByRole('link', { name: 'Skills' }));
    await user.click(await screen.findByRole('link', { name: 'Skill forge' }));
    const wheel = await screen.findByRole('list', { name: 'Branches' });
    // The first branch is open; pick the threat intelligence one
    await user.click(
      within(wheel).getByRole('button', { name: /^Cyber Threat Intelligence Specialist: 1 of/ }),
    );
    const board = screen.getByRole('group', {
      name: 'Skills of Cyber Threat Intelligence Specialist',
    });
    expect(
      within(board).getByRole('link', { name: 'Cyber threats, level 3 of 5, forged' }),
    ).toBeInTheDocument();
    const actors = within(board).getByRole('link', { name: /^Cyber threat actors,/ });
    expect(actors).toHaveAccessibleName('Cyber threat actors, level 0 of 5, ready to start');
    expect(
      within(board).getByRole('link', { name: /^Advanced and persistent cyber threats/ }),
    ).toHaveAccessibleName(/not started$/);
    actors.focus();
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Cyber threat actors' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Builds on: Cyber threats')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Aptitudes' }));
    expect(screen.getByRole('button', { name: 'Aptitudes' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(
      screen.getByRole('heading', { level: 2, name: /^Know-how 0 of 66 started/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('rim: Soft skills');

    // NICE categories borrow ECSF items through the crosswalk
    await user.click(screen.getByRole('button', { name: 'NICE work roles' }));
    await user.click(
      within(screen.getByRole('list', { name: 'Branches' })).getByRole('button', {
        name: /^Protection and Defense \(PD\):/,
      }),
    );
    await user.selectOptions(screen.getByLabelText('Work role'), 'Threat Analysis');
    expect(screen.getByRole('heading', { level: 2, name: /^Threat Analysis/ })).toBeInTheDocument();
    expect(
      within(screen.getByRole('group', { name: 'Skills of Threat Analysis' })).getByRole('link', {
        name: 'Cyber threats, level 3 of 5, forged',
      }),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Work role'), '');
    expect(
      screen.getByRole('heading', { level: 2, name: /^Protection and Defense \(PD\)/ }),
    ).toBeInTheDocument();
  });
});
