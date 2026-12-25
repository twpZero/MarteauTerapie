import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InMemoryEventStore, type EventStore } from '@/core';
import type { DeviceServices } from '@/ui/session/SessionProvider';
import { App } from '../App';
import { createRuntime } from '../createRuntime';
import { memoryDevice } from '../memoryDevice';

export type User = ReturnType<typeof userEvent.setup>;

const SPACES = ['Learn', 'Teach', 'Manage', 'Me'];

/**
 * Opens a page from the menu as a person would: its tab, in the current space or else in
 * the first space that has it (two clicks).
 */
export async function openPage(user: User, name: string) {
  // On a slow machine the menu may not have caught up with what was just done
  for (let tries = 0; !(await tryPage(user, name)); tries++) {
    if (tries === 60) throw new Error(`No tab named ${name} in the menu`);
    await act(() => new Promise((resolve) => setTimeout(resolve, 50)));
  }
}

async function tryPage(user: User, name: string): Promise<boolean> {
  const tabsHere = screen.queryByRole('navigation', { name: /^Sections of / });
  const here = tabsHere && within(tabsHere).queryByRole('link', { name });
  if (here) {
    await user.click(here);
    return true;
  }
  const main = await screen.findByRole('navigation', { name: 'Main' });
  for (const space of SPACES) {
    const link = within(main).queryByRole('link', { name: space });
    if (!link) continue;
    await user.click(link);
    const tabs = await screen.findByRole('navigation', { name: `Sections of ${space}` });
    const tab = within(tabs).queryByRole('link', { name });
    if (tab) {
      await user.click(tab);
      return true;
    }
  }
  return false;
}

export async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

/**
 * The app on an empty device, in English. With `store`, a new device whose log already
 * holds what another device wrote, as after a sync.
 */
export async function startApp(
  options: { store?: EventStore; services?: Partial<DeviceServices> } = {},
) {
  const device = { ...memoryDevice(), ...options.services };
  const store = options.store ?? new InMemoryEventStore();
  const runtime = createRuntime({
    store,
    signerFor: (id) => device.keys.get(id),
  });
  await runtime.start();
  window.location.hash = '#/';
  render(<App runtime={runtime} device={device} locale="en" />);
  return { runtime, device, store, user: userEvent.setup() };
}

export const switchTo = (user: User, name: string) =>
  user.selectOptions(screen.getByLabelText('Profile'), name);

/** Tom creates ACME; each learner joins with an invite; Tom is selected at the end. */
export async function acmeWith(user: User, learners: string[]) {
  await createProfile(user, 'Tom');
  await user.type(screen.getByLabelText('Organisation name'), 'ACME');
  await user.click(screen.getByRole('button', { name: 'Create' }));
  // The organisation exists once Tom's roles in it show.
  await screen.findByTestId('my-roles');
  for (const learner of learners) {
    await openPage(user, 'Organisation');
    await user.click(await screen.findByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;
    await switchTo(user, 'New profile…');
    await createProfile(user, learner);
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    await switchTo(user, 'Tom');
  }
}

export async function createGroup(user: User, group: string, members: string[]) {
  await openPage(user, 'Groups');
  const form = await screen.findByRole('form', { name: 'Create group' });
  await user.type(within(form).getByLabelText('Name'), group);
  await user.click(within(form).getByRole('button', { name: 'Create group' }));
  const card = await screen.findByRole('article', { name: group });
  for (const m of members) {
    await user.selectOptions(within(card).getByLabelText('Add member'), m);
    await user.click(within(card).getByRole('button', { name: 'Add' }));
  }
  await waitFor(() =>
    expect(within(card).getByText(`${members.length + 1} members`)).toBeInTheDocument(),
  );
}

export async function importFrameworks(user: User) {
  // The menu shows once the organisation exists.
  await openPage(user, 'Skills');
  await user.click((await screen.findAllByRole('link', { name: 'Manage the framework' }))[0]!);
  await user.click(await screen.findByRole('button', { name: 'Import all' }));
  await waitFor(() => expect(screen.getAllByText('Imported')).toHaveLength(5));
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Schedules a session that has already started (in 2025, or all of today when `today`),
 * with an optional focus found by search.
 */
export async function scheduleSession(
  user: User,
  title: string,
  group: string,
  focus: { search: string; item: string }[] = [],
  { today = false } = {},
) {
  await openPage(user, 'Sessions');
  await user.click(await screen.findByRole('button', { name: 'Schedule a session' }));
  const form = screen.getByRole('form', { name: 'Schedule a session' });
  await user.type(within(form).getByLabelText('Title'), title);
  if (today) {
    const d = new Date();
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    fireEvent.change(within(form).getByLabelText('Date'), { target: { value: date } });
    fireEvent.change(within(form).getByLabelText('From'), { target: { value: '00:00' } });
    fireEvent.change(within(form).getByLabelText('To'), { target: { value: '23:59' } });
  } else {
    await user.type(within(form).getByLabelText('Date'), '2025-03-02');
  }
  await user.click(within(form).getByLabelText(group));
  const search = within(form).getByLabelText('Find a skill to add');
  for (const f of focus) {
    await user.clear(search);
    await user.type(search, f.search);
    await user.click(within(form).getByLabelText(`Add ${f.item}`));
  }
  await user.click(within(form).getByRole('button', { name: 'Schedule a session' }));
  await screen.findByRole('heading', { level: 1, name: title });
}
