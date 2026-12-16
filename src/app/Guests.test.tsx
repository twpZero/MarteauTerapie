import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { groupsOf } from '@/modules/groups';
import { identityOf } from '@/modules/identity';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, createGroup, scheduleSession, startApp } from './testing/journey';

const hashOf = (link: string) => link.slice(link.indexOf('#'));

describe('attendees without an account', () => {
  it('keeps an account for an attendee, who claims it later on their own device', async () => {
    const first = await startApp();
    const { user, runtime } = first;
    await acmeWith(user, []);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;

    await user.click(await screen.findByRole('link', { name: 'Organisation' }));
    const section = await screen.findByRole('region', { name: 'Attendees without an account' });
    expect(within(section).getByText('Every member has an account.')).toBeInTheDocument();
    const form = within(section).getByRole('form', { name: 'Add the attendee' });
    await user.type(within(form).getByLabelText('Attendee name'), 'Paul');
    await user.selectOptions(within(form).getByLabelText('Affiliation'), 'External');
    await user.click(within(form).getByRole('button', { name: 'Add the attendee' }));
    expect(await within(section).findByText(/Send this link to Paul only/)).toBeInTheDocument();
    const oldLink = within(section).getByTestId('claim-link').textContent!;
    expect(screen.getByText('(no account yet)', { exact: false }).closest('td')).toHaveTextContent(
      'Paul (no account yet)',
    );
    const paul = Object.values(tenancyOf(runtime.state).tenants[tenant]!.members).find(
      (m) => m.guest,
    )!;
    expect(paul).toMatchObject({ roles: ['student'], affiliation: 'external' });
    expect(JSON.stringify(await first.store.all())).not.toMatch(/claim-[a-z0-9]{20}/);

    // Staff work with the attendee like any learner.
    await createGroup(user, 'Blue team', ['Paul']);
    await scheduleSession(user, 'Network scanning', 'Blue team');
    await user.click(screen.getByRole('button', { name: 'Mark the rest present' }));
    expect(screen.getByLabelText('Attendance of Paul')).toHaveValue('present');
    await user.click(screen.getByRole('button', { name: 'Save register' }));
    expect(await screen.findByText('Register saved')).toBeInTheDocument();
    const marked = runtime.log().filter((x) => x.event.type === 'classroom.attendance.marked');
    expect(marked.map((x) => [x.status, x.event.payload])).toContainEqual([
      'applied',
      expect.objectContaining({ learner: paul.userId }),
    ]);

    await user.click(screen.getByRole('link', { name: 'Organisation' }));
    const again = await screen.findByRole('region', { name: 'Attendees without an account' });
    await user.click(within(again).getByRole('button', { name: 'New claim link for Paul' }));
    await waitFor(() =>
      expect(within(again).getByTestId('claim-link').textContent).not.toBe(oldLink),
    );
    const link = within(again).getByTestId('claim-link').textContent!;
    expect(link).toContain(`guest=${paul.userId}`);
    cleanup();

    // Paul's own device, once it has the organisation's log.
    const second = await startApp({ store: first.store });
    window.location.hash = hashOf(oldLink);
    expect(await screen.findByRole('alert')).toHaveTextContent('This link no longer works');
    window.location.hash = hashOf(link);
    expect(await screen.findByText(/Paul, this account was kept for you/)).toBeInTheDocument();
    const name = screen.getByLabelText('Display name');
    expect(name).toHaveValue('Paul');
    await second.user.clear(name);
    await second.user.type(name, 'Paul Martin');
    await second.user.click(screen.getByRole('button', { name: 'Open my account' }));
    expect(await screen.findByText('Hello Paul Martin')).toBeInTheDocument();

    const state = second.runtime.state;
    expect(identityOf(state).users[paul.userId]?.displayName).toBe('Paul Martin');
    expect(tenancyOf(state).tenants[tenant]!.members[paul.userId]?.guest).toBeUndefined();
    expect(groupsOf(state, tenant, paul.userId).map((g) => g.name)).toEqual(['Blue team']);
    expect(second.device.keys.get(paul.userId)).toBeDefined();

    // The link is spent.
    window.location.hash = hashOf(link);
    expect(await screen.findByText(/This account is already in use/)).toBeInTheDocument();
  });

  it('explains an incomplete link', async () => {
    await startApp();
    window.location.hash = '#/claim?org=acme';
    expect(await screen.findByRole('alert')).toHaveTextContent('This link is incomplete');
  });
});
