import { screen, within } from '@testing-library/react';
import { competencyDrafts as d, ecsfItemId } from '@/modules/competency';
import { groupDrafts } from '@/modules/groups';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, importFrameworks, startApp, switchTo, openPage } from './testing/journey';

describe('skill forge', () => {
  it('shows the branches as tiles, lit as they are earned', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);

    window.location.hash = '#/competencies/forge';
    // The old address leads to the skills, where a new organisation is told how to start
    expect(await screen.findByText('No competencies yet.')).toBeInTheDocument();
    expect(window.location.hash).toBe('#/competencies');
    expect(screen.getAllByRole('link', { name: 'Manage the framework' })).toHaveLength(2);
    await switchTo(user, 'Sara');
    await openPage(user, 'Skills');
    expect(await screen.findByText('No competencies yet.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Manage the framework' })).not.toBeInTheDocument();
    await switchTo(user, 'Tom');

    await importFrameworks(user);
    const members = Object.values(Object.values(tenancyOf(runtime.state).tenants)[0]!.members);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => m.userId !== tom)!.userId;
    await runtime.dispatch(
      d.grant(tom, tenant, ecsfItemId('knowledge', 'Cyber threats'), sara, { level: 3 }),
    );
    await switchTo(user, 'Sara');

    await openPage(user, 'Skills');
    // The forge comes first, the list is one click away
    const views = await screen.findByRole('navigation', { name: 'Views of the skills' });
    expect(within(views).getByRole('link', { name: 'Forge' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    await user.click(within(views).getByRole('link', { name: 'List' }));
    expect(await screen.findByLabelText('Search')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Forge' }));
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
    const buildsOn = screen.getByText(/^Builds on/);
    expect(buildsOn).toHaveTextContent('Builds on: Cyber threats');
    expect(within(buildsOn).getByRole('link', { name: 'Cyber threats' })).toBeInTheDocument();

    // On a touch screen, a first tap shows a tile and its links; the next one opens it
    const threats = within(board).getByRole('link', { name: /^Cyber threats,/ });
    await user.pointer({ keys: '[TouchA]', target: threats });
    expect(
      await screen.findByRole('heading', { level: 3, name: 'Cyber threats' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/competencies');
    expect(screen.getByText(/^Opens the way to/)).toHaveTextContent(/Cyber threat actors/);
    await user.pointer({ keys: '[TouchA]', target: threats });
    expect(window.location.hash).toBe(`#/competencies/${ecsfItemId('knowledge', 'Cyber threats')}`);
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Cyber threats' }),
    ).toBeInTheDocument();
    window.history.back();
    await screen.findByRole('button', { name: 'Aptitudes' });
    await user.click(
      within(await screen.findByRole('list', { name: 'Branches' })).getByRole('button', {
        name: /^Cyber Threat Intelligence Specialist: 1 of/,
      }),
    );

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

  it('draws a group’s forge for staff, lit where most of the group started', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara', 'Sam']);
    await importFrameworks(user);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(org.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const [sara, sam] = members.filter((m) => m.userId !== tom).map((m) => m.userId) as [
      string,
      string,
    ];
    const threats = ecsfItemId('knowledge', 'Cyber threats');
    const actors = ecsfItemId('knowledge', 'Cyber threat actors');
    for (const draft of [
      groupDrafts.create(tom, tenant, 'blue', 'Blue team'),
      groupDrafts.addMember(tom, tenant, 'blue', sara),
      groupDrafts.addMember(tom, tenant, 'blue', sam),
      d.grant(tom, tenant, threats, sara, { level: 2 }),
      d.grant(tom, tenant, threats, sam, { level: 1 }),
      d.grant(tom, tenant, actors, sara, { level: 1 }),
    ]) {
      await runtime.dispatch(draft);
    }

    // A link kept from before opens the same group
    window.location.hash = '#/competencies/forge?group=blue';
    expect(await screen.findByLabelText('Whose forge')).toHaveDisplayValue('Blue team');
    await user.selectOptions(screen.getByLabelText('Whose forge'), 'Mine');
    expect(window.location.hash).toBe('#/competencies');
    await user.selectOptions(screen.getByLabelText('Whose forge'), 'Blue team');
    expect(window.location.hash).toBe('#/competencies?group=blue');
    expect(screen.getByText(/^Blue team, 2 learners: a tile is lit/)).toBeInTheDocument();
    await user.click(
      within(screen.getByRole('list', { name: 'Branches' })).getByRole('button', {
        name: /^Cyber Threat Intelligence Specialist:/,
      }),
    );
    const board = screen.getByRole('group', {
      name: 'Skills of Cyber Threat Intelligence Specialist',
    });
    expect(
      within(board).getByRole('link', {
        name: 'Cyber threats, started by 2 of 2 learners, started by most',
      }),
    ).toBeInTheDocument();
    const half = within(board).getByRole('link', { name: /^Cyber threat actors,/ });
    expect(half).toHaveAccessibleName(
      'Cyber threat actors, started by 1 of 2 learners, started by most',
    );
    expect(
      within(board).getAllByRole('link', { name: /ready for the group$/ }).length,
    ).toBeGreaterThan(0);
    half.focus();
    expect(
      await screen.findByRole('link', { name: 'Plan a session on it for Blue team' }),
    ).toHaveAttribute('href', `#/sessions?plan=blue&focus=${encodeURIComponent(actors)}`);
    expect(screen.getByRole('list', { name: 'Legend' })).toHaveTextContent('ready for the group');

    // Back to my own forge
    await user.selectOptions(screen.getByLabelText('Whose forge'), 'Mine');
    expect(screen.queryByText(/a tile is lit/)).not.toBeInTheDocument();
  });
});
