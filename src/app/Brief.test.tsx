import { screen, within } from '@testing-library/react';
import { classroomDrafts as cl } from '@/modules/classroom';
import { requestFor } from '@/modules/credentials';
import { groupDrafts } from '@/modules/groups';
import { tenancyOf } from '@/modules/tenancy';
import { cyberTrainers, trainersDrafts as d } from '@/modules/trainers';
import { acmeWith, startApp } from './testing/journey';

describe('teacher brief', () => {
  it('shares roughly how much a teacher taught and the micro-badges they earned', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenancyOf(runtime.state).tenants[org]!.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => !m.roles.includes('owner'))!.userId;
    await runtime.dispatch(groupDrafts.create(tom, org, 'blue', 'Blue team'));
    await runtime.dispatch(groupDrafts.addMember(tom, org, 'blue', sara));
    // Three full days of teaching, long past: 24 hours
    for (const day of ['05', '06', '07']) {
      await runtime.dispatch(
        cl.schedule(tom, org, `s${day}`, {
          title: 'Bootcamp',
          groups: ['blue'],
          start: `2026-01-${day}T09:00:00.000Z`,
          end: `2026-01-${day}T17:00:00.000Z`,
          meeting: { kind: 'none' },
        }),
      );
    }
    await runtime.dispatch(d.importFramework(tom, org, cyberTrainers));
    await runtime.dispatch(d.enrol(tom, org, tom, []));
    await runtime.dispatch(d.awardBadge(tom, org, tom, 'H1.1'));

    window.location.hash = `#/trainers/${tom}`;
    await user.click(await screen.findByRole('link', { name: 'Share my teacher brief' }));
    expect(await screen.findByText('24 hours of live teaching so far')).toBeInTheDocument();
    expect(screen.getByRole('meter', { name: 'On the way to 100 hours' })).toBeInTheDocument();
    const preview = screen.getByRole('article', { name: 'Tom' });
    expect(
      within(preview).getByText('20+ hours of live teaching, face to face or by video'),
    ).toBeInTheDocument();
    expect(
      within(preview).getByText('3 sessions taught · 0 courses written · 0 labs written'),
    ).toBeInTheDocument();
    expect(within(preview).getByText('H1.1 · Action verb')).toBeInTheDocument();

    // Counts left out; the link carries the brief, checked for anyone who opens it
    await user.click(
      screen.getByRole('checkbox', { name: 'Sessions taught, courses and labs written' }),
    );
    expect(within(preview).queryByText(/sessions taught/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Create a share link' }));
    const url = ((await screen.findByLabelText('Share link')) as HTMLInputElement).value;
    window.location.hash = url.slice(url.indexOf('#'));
    expect(
      await screen.findByText('Signed by its holder: nothing was changed since it was shared.'),
    ).toBeInTheDocument();
    const shared = screen.getByRole('article', { name: 'Tom' });
    expect(within(shared).getByRole('heading', { name: 'Teaching' })).toBeInTheDocument();
    expect(within(shared).getByText(/^20\+ hours/)).toBeInTheDocument();
    expect(within(shared).getByText('H1.1 · Action verb')).toBeInTheDocument();
    expect(within(shared).queryByText(/sessions taught/)).toBeNull();
  }, 20_000);
});

describe('trainer credentials', () => {
  it('lets a trainer get their micro-badges as credentials in their name', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenancyOf(runtime.state).tenants[org]!.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    await user.click(await screen.findByRole('link', { name: 'Integrations' }));
    await user.click(
      await screen.findByRole('button', { name: 'Issue credentials from this device' }),
    );
    await screen.findByTestId('issuer-did');
    await runtime.dispatch(d.importFramework(tom, org, cyberTrainers));
    await runtime.dispatch(d.enrol(tom, org, tom, []));
    await runtime.dispatch(d.awardBadge(tom, org, tom, 'H1.1'));

    window.location.hash = `#/trainers/${tom}`;
    expect(await screen.findByRole('heading', { name: 'My credentials' })).toBeInTheDocument();
    const name = screen.getByLabelText('Your name, as it should appear');
    await user.clear(name);
    await user.type(name, 'Tom Durand');
    await user.click(
      screen.getByRole('button', { name: 'Get the credential for H1.1 · Action verb' }),
    );
    // This device holds the issuer key: it signs at once
    expect(
      await screen.findByRole(
        'button',
        { name: 'Download the credential for H1.1 · Action verb' },
        { timeout: 5000 },
      ),
    ).toBeInTheDocument();
    const issued = requestFor(runtime.state, org, tom, 'H1.1', 'trainer-badge')!.issued!;
    expect(issued.credential.name).toBe('H1.1 · Action verb');
    expect(issued.credential.credentialSubject.identifier?.[0]?.identityHash).toBe('Tom Durand');

    // The brief carries it, checked by whoever opens the link
    await user.click(screen.getByRole('link', { name: 'Share my teacher brief' }));
    await user.click(await screen.findByRole('button', { name: 'Create a share link' }));
    const url = ((await screen.findByLabelText('Share link')) as HTMLInputElement).value;
    window.location.hash = url.slice(url.indexOf('#'));
    await screen.findByText('Signed by its holder: nothing was changed since it was shared.');
    const shared = screen.getByRole('article', { name: 'Tom' });
    expect(
      await within(shared).findByText(/^Verified credential from ACME/, {}, { timeout: 5000 }),
    ).toHaveTextContent('issued to the holder of this portfolio.');
  }, 20_000);
});
