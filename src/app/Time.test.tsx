import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InMemoryEventStore, type EventDraft } from '@/core';
import { accessDrafts } from '@/modules/access';
import { catalogDrafts as c, catalogOf } from '@/modules/catalog';
import { identityOf } from '@/modules/identity';
import { currentMemberKey, keyringOf } from '@/modules/keyring';
import { tenancyOf } from '@/modules/tenancy';
import {
  certificatesOf,
  providerReady,
  timeRecordsOf,
  type TimePayload,
} from '@/modules/timekeeping';
import { queueKey } from '@/ui/time/LearningClock';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';
import { openPage } from './testing/journey';

type User = ReturnType<typeof userEvent.setup>;

async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

async function join(user: User, name: string, token: string) {
  await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
  await createProfile(user, name);
  await user.type(screen.getByLabelText('Invite code or link'), token);
  await user.click(screen.getByRole('button', { name: 'Join' }));
  await screen.findByTestId('my-roles');
}

/** Every day since 2020: the tests do not depend on today's date. */
const ALL = '?from=2020-01-01&to=2099-12-31';
const go = (hash: string) => act(() => void (window.location.hash = hash));

describe('learning time journey', () => {
  it('records a learner’s time, shows it to them and to HR, and certifies it', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({
      store: new InMemoryEventStore(),
      signerFor: (id) => device.keys.get(id),
    });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    await createProfile(user, 'Olga');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await openPage(user, 'Organisation');
    await user.click(await screen.findByRole('button', { name: 'Create invite' }));
    await join(user, 'Sara', (await screen.findByTestId('invite-token')).textContent!);

    const users = identityOf(runtime.state).users;
    const id = (name: string) => Object.keys(users).find((u) => users[u]!.displayName === name)!;
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    // Sara's device makes itself known (a box for her keys)
    await waitFor(() =>
      expect(Object.values(keyringOf(runtime.state, tenant).boxes)).toContain(id('Sara')),
    );
    const [olga, sara] = [id('Olga'), id('Sara')];
    const run = (d: EventDraft) => act(() => runtime.dispatch(d).then(() => undefined));
    await run(c.createCourse(olga, tenant, 'web', { title: 'Web basics' }));
    await run(c.createLesson(olga, tenant, 'web', 'l1', 'HTTP'));
    await run(c.publishCourse(olga, tenant, 'web'));
    await run(
      accessDrafts.grant(
        olga,
        tenant,
        { kind: 'course', id: 'web' },
        { to: { kind: 'tenant' }, permission: 'view' },
      ),
    );

    // The teacher sets how long the lesson takes
    await user.selectOptions(screen.getByLabelText('Profile'), 'Olga');
    await go('#/courses/web/lessons/l1/edit');
    await user.type(await screen.findByLabelText('Standard duration (minutes)'), '30');
    await user.click(screen.getByRole('button', { name: 'Save lesson' }));
    await waitFor(() => expect(catalogOf(runtime.state).lessons['l1']?.minutes).toBe(30));

    // Sara's device measured 20 minutes while no staff device had handed her a key yet
    const now = Date.now();
    const measured: TimePayload = {
      activity: 'lesson',
      course: 'web',
      lesson: 'l1',
      start: new Date(now - 25 * 60_000).toISOString(),
      end: new Date(now - 5 * 60_000).toISOString(),
      active: 1200,
    };
    await device.settings.set(queueKey(tenant, sara), [measured]);
    await waitFor(() => expect(currentMemberKey(runtime.state, tenant, sara)).toBeDefined());

    // Once her key is there, the waiting record goes out
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    await waitFor(() => expect(timeRecordsOf(runtime.state, tenant, sara)).toHaveLength(1));
    expect(device.settings.get(queueKey(tenant, sara))).toEqual([]);

    // She completes the lesson, told that her time counts
    await go('#/courses/web/lessons/l1');
    expect(await screen.findByText(/Your active time on this page counts/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark lesson as complete' }));
    await screen.findByText('Lesson completed');

    // Her own page: what is recorded, who sees it, and her hours
    await openPage(user, 'Learning time');
    expect(await screen.findByRole('heading', { name: 'My learning time' })).toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'What is recorded' })).toHaveTextContent(
      'no keystrokes',
    );
    await go(`#/time/me${ALL}`);
    const summary = await screen.findByLabelText('Summary');
    expect(within(summary).getByText('Hours followed').nextSibling).toHaveTextContent('30 min');
    expect(within(summary).getByText('Active time measured').nextSibling).toHaveTextContent(
      '20 min',
    );
    expect(screen.getByRole('table', { name: 'Connection log' })).toHaveTextContent(
      'Web basics › HTTP',
    );
    // No certificate link for her: certificates are HR's
    expect(screen.queryByRole('link', { name: 'Certificate for Web basics' })).toBeNull();

    // HR: the team, the provider details, then the certificate
    await user.selectOptions(screen.getByLabelText('Profile'), 'Olga');
    await go(`#/time${ALL}`);
    const team = await screen.findByRole('table', { name: 'Learning time' });
    expect(within(team).getByRole('row', { name: /Sara/ })).toHaveTextContent('30 min');
    // The provider's details come first on the certificates page until they are filled in
    await go('#/certificates');
    const provider = await screen.findByRole('form', { name: 'Training provider details' });
    await user.type(within(provider).getByLabelText('Organisation name'), 'ACME Training');
    await user.type(within(provider).getByLabelText('Signatory'), 'Olga Owner');
    await user.type(within(provider).getByLabelText('City (for “made at”)'), 'Lyon');
    await user.click(within(provider).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(providerReady(runtime.state, tenant)).toBe(true));

    await go(`#/time${ALL}`);
    await user.click(await screen.findByRole('link', { name: 'Sara' }));
    await user.click(await screen.findByRole('link', { name: 'Certificate for Web basics' }));
    const certificate = await screen.findByRole('article', { name: 'Certificate of completion' });
    expect(certificate).toHaveTextContent('Olga Owner');
    expect(certificate).toHaveTextContent('0.5 hours followed');
    expect(certificate).toHaveTextContent('At a distance');
    expect(screen.getByLabelText('Employer named on the certificate')).toHaveValue('ACME Training');
    // No legal name yet: HR adds it here, and the certificate prints it
    expect(screen.getByText(/No legal name yet/)).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Legal name of Sara' }), 'Sara Martin');
    await user.click(screen.getByRole('button', { name: 'Save the legal name' }));
    await waitFor(() => expect(certificate).toHaveTextContent('Sara Martin'));
    expect(screen.queryByText(/No legal name yet/)).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Sign the certificate' }));
    expect(await screen.findByText(/Signed electronically by Olga/)).toBeInTheDocument();
    expect(screen.getByText(/Made at Lyon/)).toBeInTheDocument();
    expect(certificatesOf(runtime.state, tenant, sara)).toMatchObject([
      {
        course: 'web',
        minutes: 30,
        modality: 'distance',
        employer: 'ACME Training',
        learnerName: 'Sara Martin',
      },
    ]);

    // Sara finds it on her page
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    await go(`#/time/me${ALL}`);
    const issued = await screen.findByRole('link', { name: 'Web basics' });
    await user.click(issued);
    expect(await screen.findByText(/Signed electronically by Olga/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign the certificate' })).toBeNull();
  });
});
