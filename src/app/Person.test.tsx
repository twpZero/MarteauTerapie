import { screen, within } from '@testing-library/react';
import { competencyDrafts as d, ecsfItemId } from '@/modules/competency';
import { identityOf } from '@/modules/identity';
import { recognitionDrafts } from '@/modules/recognition';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, importFrameworks, startApp, switchTo } from './testing/journey';

describe('person page', () => {
  it('shows a person’s badges and forge, to them and to staff only', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara', 'Ali']);
    await importFrameworks(user);
    const tenant = Object.values(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenant.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const users = identityOf(runtime.state).users;
    const sara = members.find((m) => users[m.userId]?.displayName === 'Sara')!.userId;
    await runtime.dispatch(
      d.grant(tom, tenant.id, ecsfItemId('knowledge', 'Cyber threats'), sara, { level: 2 }),
    );
    await runtime.dispatch(
      recognitionDrafts.saveBadge(tom, tenant.id, 'helper', {
        name: 'Helper',
        icon: '🤝',
        color: '#1a7f5a',
        audience: 'everyone',
      }),
    );
    await runtime.dispatch(recognitionDrafts.award(tom, tenant.id, 'helper', sara));

    // Tom runs sessions: a member's name opens their page
    await user.click(screen.getByRole('link', { name: 'Organisation' }));
    await user.click(await screen.findByRole('link', { name: 'Sara' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Sara' })).toBeInTheDocument();
    const summary = screen.getByLabelText('At a glance');
    expect(summary).toHaveTextContent('Badges1');
    expect(summary).toHaveTextContent('Skills started1');
    const badges = screen.getByRole('region', { name: 'Badges' });
    expect(within(badges).getByRole('link', { name: 'Helper' })).toBeInTheDocument();
    const forge = screen.getByRole('region', { name: 'Skill forge' });
    expect(within(forge).getByRole('list', { name: 'Branches' })).toBeInTheDocument();
    await user.click(
      within(forge).getByRole('button', { name: /^Cyber Threat Intelligence Specialist: 1 of/ }),
    );
    expect(
      within(forge).getByRole('link', { name: 'Cyber threats, level 2 of 5, forged' }),
    ).toBeInTheDocument();
    expect(within(forge).getByRole('heading', { level: 3, name: /^Cyber Threat/ })).toBeVisible();

    // Ali opens their own page from the menu, not Sara's
    await switchTo(user, 'Ali');
    await user.click(screen.getByRole('link', { name: 'My profile' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Ali' })).toBeInTheDocument();
    expect(screen.getByText('No badges yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Share my portfolio' })).toBeInTheDocument();
    window.location.hash = `#/people/${sara}`;
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Organisation' }));
    expect(await screen.findByRole('cell', { name: /^Sara/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sara' })).not.toBeInTheDocument();
  });
});
