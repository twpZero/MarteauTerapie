import { screen, waitFor, within } from '@testing-library/react';
import { accessDrafts } from '@/modules/access';
import { catalogDrafts } from '@/modules/catalog';
import { competencyDrafts, ecsfItemId } from '@/modules/competency';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, importFrameworks, startApp, switchTo } from './testing/journey';

describe('target job', () => {
  it('lets a learner aim for a job and focuses home, skills and courses on it', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await importFrameworks(user);
    // A published course aligned with an item of the Incident Responder profile
    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = tenancyOf(runtime.state).tenants[org]!.members;
    const tom = Object.values(members).find((m) => m.roles.includes('owner'))!.userId;
    const tools = ecsfItemId('knowledge', 'Incident handling tools');
    await runtime.dispatch(
      catalogDrafts.createCourse(tom, org, 'ir-101', {
        title: 'Incident response 101',
        classification: 'internal',
      }),
    );
    await runtime.dispatch(catalogDrafts.publishCourse(tom, org, 'ir-101'));
    await runtime.dispatch(
      accessDrafts.grant(
        tom,
        org,
        { kind: 'course', id: 'ir-101' },
        { to: { kind: 'tenant' }, permission: 'view' },
      ),
    );
    await runtime.dispatch(
      competencyDrafts.align(tom, org, { kind: 'course', id: 'ir-101' }, tools, {
        level: 1,
        points: 10,
      }),
    );

    await switchTo(user, 'Sara');
    window.location.hash = '#/';
    const next = await screen.findByRole('region', { name: 'Your next step' });
    expect(within(next).getByText('Start a course')).toBeInTheDocument();
    expect(within(next).getByRole('link', { name: 'Browse courses' })).toBeInTheDocument();
    const card = await screen.findByRole('region', { name: 'Your target job' });
    await user.selectOptions(within(card).getByLabelText('Target job'), 'Cyber Incident Responder');
    const target = await screen.findByRole('region', {
      name: 'Your target job: Cyber Incident Responder',
    });
    expect(within(target).getByText(/^0 of \d+ items reached \(0%\)$/)).toBeInTheDocument();
    expect(within(target).getAllByRole('listitem')).toHaveLength(3);
    expect(within(target).getByText(/more items in the profile/)).toBeInTheDocument();
    // The next step now points at the target's nearest item
    expect(
      within(screen.getByRole('region', { name: 'Your next step' })).getByText(
        /points to its next level/,
      ),
    ).toBeInTheDocument();

    // Courses that help are tagged
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    const course = await screen.findByRole('article', { name: 'Incident response 101' });
    expect(within(course).getByText('For your target job')).toBeInTheDocument();

    // The skill tree shows the target's items only, unless asked otherwise
    await user.click(screen.getByRole('link', { name: 'Skills' }));
    const only = await screen.findByLabelText('Only Cyber Incident Responder');
    expect(only).toBeChecked();
    const count = () => Number(/(\d+)/.exec(screen.getByText(/^\d+ competenc/).textContent!)![1]);
    const focused = count();
    await user.click(only);
    expect(count()).toBeGreaterThan(focused);

    // Profiles show the target and let the learner change it
    await user.click(screen.getByRole('link', { name: 'Profile coverage' }));
    const responder = await screen.findByRole(
      'article',
      { name: /^Cyber Incident Responder/ },
      // The profiles page renders every ECSF item: slow runners need longer.
      { timeout: 10_000 },
    );
    expect(within(responder).getByText('Your target job')).toBeInTheDocument();
    const pentester = screen.getByRole('article', { name: /^Penetration Tester/ });
    await user.click(within(pentester).getByRole('button', { name: 'Aim for Penetration Tester' }));
    await waitFor(() => expect(within(pentester).getByText('Your target job')).toBeInTheDocument());
    expect(within(responder).queryByText('Your target job')).not.toBeInTheDocument();

    // Cleared from the home page
    await user.click(screen.getByRole('link', { name: 'Home' }));
    const home = await screen.findByRole('region', {
      name: 'Your target job: Penetration Tester',
    });
    await user.click(within(home).getByText('Change target'));
    await user.selectOptions(within(home).getByLabelText('Target job'), 'None');
    expect(await screen.findByRole('region', { name: 'Your target job' })).toBeInTheDocument();
  });
});
