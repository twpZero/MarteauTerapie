import { screen, within } from '@testing-library/react';
import { identityOf } from '@/modules/identity';
import { recognitionDrafts } from '@/modules/recognition';
import { tenancyDrafts, tenancyOf } from '@/modules/tenancy';
import { cyberTrainers, trainersDrafts } from '@/modules/trainers';
import { acmeWith, startApp, switchTo } from './testing/journey';

const tabs = () =>
  within(screen.getByRole('navigation', { name: 'Parts of this profile' }))
    .getAllByRole('link')
    .map((x) => x.textContent);
const go = (path: string) => {
  window.location.hash = `#${path}`;
};

describe('one profile page', () => {
  it('shows a trainer to a learner, and keeps the rest to those who may read it', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Nadia', 'Sara']);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const idOf = (name: string) => Object.keys(users).find((u) => users[u]!.displayName === name)!;
    const [tom, nadia, sara] = ['Tom', 'Nadia', 'Sara'].map(idOf) as [string, string, string];
    await runtime.dispatch(trainersDrafts.importFramework(tom, tenant, cyberTrainers));
    await runtime.dispatch(tenancyDrafts.setRoles(tom, tenant, nadia, ['teacher']));
    await runtime.dispatch(trainersDrafts.awardBadge(nadia, tenant, nadia, 'H1.1'));
    await runtime.dispatch(
      recognitionDrafts.saveBadge(tom, tenant, 'helper', {
        name: 'Helper',
        icon: '🤝',
        color: '#1a7f5a',
        audience: 'everyone',
      }),
    );
    await runtime.dispatch(recognitionDrafts.award(tom, tenant, 'helper', nadia));

    // Nadia opens her logbook from the address the app gave before
    await switchTo(user, 'Nadia');
    go('/people/me/coaching');
    expect(await screen.findByRole('heading', { name: 'Logbook' })).toBeInTheDocument();
    expect(window.location.hash).toBe(`#/people/${nadia}/coaching`);
    expect(tabs()).toEqual(['Overview', 'Skills', 'Teaching', 'Coaching']);
    // Her own page is under Me
    expect(screen.getByRole('navigation', { name: 'Sections of Me' })).toBeInTheDocument();
    go(`/trainers/${nadia}`);
    expect(await screen.findByRole('heading', { name: 'My rank' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Helper' })).toBeInTheDocument();

    // Tom runs the programme: her page sits with the trainers, without her settings
    await switchTo(user, 'Tom');
    go(`/people/${nadia}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Nadia' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Sections of Teach' })).toBeInTheDocument();
    expect(tabs()).toContain('Coaching');
    expect(screen.queryByRole('heading', { name: 'My rank' })).not.toBeInTheDocument();

    // Sara, a learner, sees the trainer: not her badges, her forge or her coaching
    await switchTo(user, 'Sara');
    go(`/people/${nadia}`);
    expect(await screen.findByRole('heading', { level: 1, name: 'Nadia' })).toBeInTheDocument();
    expect(tabs()).toEqual(['Overview', 'Skills', 'Teaching']);
    expect(screen.getByLabelText('At a glance')).toHaveTextContent('Trainer micro-badges1of 80');
    expect(screen.getByText('Rank not shown')).toBeInTheDocument();
    expect(screen.queryByText('Helper')).not.toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Legal name' })).not.toBeInTheDocument();
    go(`/people/${nadia}/skills`);
    expect(await screen.findByRole('heading', { name: 'Trainer skills' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Skill forge' })).not.toBeInTheDocument();
    for (const path of [
      `/people/${nadia}/coaching`,
      `/people/${tom}`,
      `/people/${sara}/teaching`,
    ]) {
      go(path);
      expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
    }

    // Without the role, only the file remains, for those who could read it
    await runtime.dispatch(tenancyDrafts.setRoles(tom, tenant, nadia, ['student']));
    go(`/people/${nadia}/skills`);
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
    await switchTo(user, 'Tom');
    go(`/people/${nadia}/coaching`);
    expect(await screen.findByText(/^No longer a trainer here/)).toBeInTheDocument();
  });
});
