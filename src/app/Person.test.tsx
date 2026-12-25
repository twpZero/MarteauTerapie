import { screen, waitFor, within } from '@testing-library/react';
import { competencyDrafts as d, ecsfItemId } from '@/modules/competency';
import { identityOf } from '@/modules/identity';
import { keyringOf, memberKeys } from '@/modules/keyring';
import { recognitionDrafts } from '@/modules/recognition';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, importFrameworks, startApp, switchTo, openPage } from './testing/journey';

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
    await openPage(user, 'Organisation');
    await user.click(await screen.findByRole('link', { name: 'Sara' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Sara' })).toBeInTheDocument();
    const summary = screen.getByLabelText('At a glance');
    expect(summary).toHaveTextContent('Badges1');
    expect(summary).toHaveTextContent('Skills started1');
    const badges = screen.getByRole('region', { name: 'Badges' });
    expect(within(badges).getByRole('link', { name: 'Helper' })).toBeInTheDocument();
    // A learner has two parts: what they achieved, and their skills
    const tabs = screen.getByRole('navigation', { name: 'Parts of this profile' });
    expect(
      within(tabs)
        .getAllByRole('link')
        .map((x) => x.textContent),
    ).toEqual(['Overview', 'Skills']);
    await user.click(within(tabs).getByRole('link', { name: 'Skills' }));
    const forge = await screen.findByRole('region', { name: 'Skill forge' });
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
    await openPage(user, 'My profile');
    expect(await screen.findByRole('heading', { level: 1, name: 'Ali' })).toBeInTheDocument();
    expect(screen.getByText('No badges yet.')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Share my portfolio' })).toBeInTheDocument();

    // Their legal name, for official documents only: the pseudonym stays everywhere else
    let legal = screen.getByRole('form', { name: 'Legal name' });
    expect(legal).toHaveTextContent(/only you and the staff of ACME can read it/);
    await user.type(within(legal).getByLabelText('My legal name'), 'Alice Durand');
    await user.click(within(legal).getByRole('button', { name: 'Save the legal name' }));
    // Ali's key is only made once someone on the staff opens the app after Ali joined
    expect(await within(legal).findByRole('alert')).toHaveTextContent(/not ready yet/);
    const ali = members.find((m) => users[m.userId]?.displayName === 'Ali')!.userId;
    await waitFor(() =>
      expect(Object.values(keyringOf(runtime.state, tenant.id).boxes)).toContain(ali),
    );
    await switchTo(user, 'Tom');
    await waitFor(() =>
      expect(memberKeys(keyringOf(runtime.state, tenant.id), ali)).toHaveLength(1),
    );
    await switchTo(user, 'Ali');
    await openPage(user, 'My profile');
    let legal2 = await screen.findByRole('form', { name: 'Legal name' });
    await user.clear(within(legal2).getByLabelText('My legal name'));
    await user.type(within(legal2).getByLabelText('My legal name'), 'Alice Durand');
    await waitFor(async () => {
      legal2 = screen.getByRole('form', { name: 'Legal name' });
      await user.click(within(legal2).getByRole('button', { name: 'Save the legal name' }));
      expect(legal2.textContent).toContain('Legal name saved.');
    });
    legal = legal2;
    expect(within(legal).getByLabelText('My legal name')).toHaveValue('Alice Durand');
    expect(screen.getByRole('heading', { level: 1, name: 'Ali' })).toBeInTheDocument();
    await waitFor(() =>
      expect(tenancyOf(runtime.state).tenants[tenant.id]!.members[ali]?.legalName).toBe(
        'Alice Durand',
      ),
    );
    // An empty name forgets it
    await user.clear(within(legal).getByLabelText('My legal name'));
    await user.click(within(legal).getByRole('button', { name: 'Save the legal name' }));
    expect(await within(legal).findByText('Legal name removed.')).toBeInTheDocument();
    await user.type(within(legal).getByLabelText('My legal name'), 'Alice Durand');
    await user.click(within(legal).getByRole('button', { name: 'Save the legal name' }));
    await within(legal).findByText('Legal name saved.');

    window.location.hash = `#/people/${sara}`;
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
    await openPage(user, 'Organisation');
    expect(await screen.findByRole('cell', { name: /^Sara/ })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sara' })).not.toBeInTheDocument();

    // Staff read it on the person's page; other learners never see it
    expect(screen.queryByText('Alice Durand')).toBeNull();
    await switchTo(user, 'Tom');
    window.location.hash = `#/people/${ali}`;
    const theirs = await screen.findByRole('form', { name: 'Legal name' });
    expect(within(theirs).getByLabelText('Legal name of Ali')).toHaveValue('Alice Durand');
    expect(theirs).toHaveTextContent(/the display name Ali stays/);
  });
});
