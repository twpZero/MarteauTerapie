import { screen, within } from '@testing-library/react';
import { tenancyOf } from '@/modules/tenancy';
import { activeTrainer, cyberTrainers, trainersDrafts } from '@/modules/trainers';
import { catalogDrafts } from '@/modules/catalog';
import { accessDrafts } from '@/modules/access';
import { createProfile, startApp, switchTo } from './testing/journey';

describe('trainers on their content', () => {
  it('invites an external trainer, and shows their ring on courses once they show their rank', async () => {
    const { user, runtime } = await startApp();
    await createProfile(user, 'Olga');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const olga = Object.values(tenancyOf(runtime.state).tenants[org]!.members)[0]!.userId;
    await runtime.dispatch(trainersDrafts.importFramework(olga, org, cyberTrainers));

    // An external trainer invite
    await user.click(await screen.findByRole('link', { name: 'Organisation' }));
    const form = await screen.findByRole('form', { name: 'New invite' });
    await user.selectOptions(within(form).getByLabelText('Role'), 'Trainer');
    await user.selectOptions(within(form).getByLabelText('Affiliation'), 'External');
    expect(
      within(form).getByText(/enrolled in the trainer programme as soon as they join/),
    ).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;
    await switchTo(user, 'New profile…');
    await createProfile(user, 'Xavier');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    const xavier = Object.values(tenancyOf(runtime.state).tenants[org]!.members).find(
      (m) => m.userId !== olga,
    )!;
    expect(xavier).toMatchObject({ roles: ['teacher'], affiliation: 'external' });
    expect(activeTrainer(runtime.state, org, xavier.userId)).toBeDefined();

    // Xavier writes a course for internal learners
    await runtime.dispatch(
      catalogDrafts.createCourse(xavier.userId, org, 'dfir', {
        title: 'DFIR basics',
        classification: 'internal',
      }),
    );
    await runtime.dispatch(
      accessDrafts.grant(
        olga,
        org,
        { kind: 'course', id: 'dfir' },
        { to: { kind: 'tenant' }, permission: 'view' },
      ),
    );
    window.location.hash = '#/catalog';
    let card = await screen.findByRole('article', { name: 'DFIR basics' });
    expect(within(card).getByText('Xavier')).toBeInTheDocument();
    expect(within(card).queryByRole('img', { name: /micro-badges/ })).toBeNull();

    // Once he shows his rank, his ring appears and leads to his page
    await runtime.dispatch(
      trainersDrafts.profile(xavier.userId, org, { showRank: true, feminine: false }),
    );
    await switchTo(user, 'Olga');
    window.location.hash = '#/catalog';
    card = await screen.findByRole('article', { name: 'DFIR basics' });
    expect(
      within(card).getByRole('img', { name: /^Xavier, .*0 of 80 micro-badges$/ }),
    ).toBeInTheDocument();
    expect(within(card).getByRole('link', { name: 'Xavier' })).toHaveAttribute(
      'href',
      `#/trainers/${xavier.userId}`,
    );
  });
});
