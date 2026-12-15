import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

type User = ReturnType<typeof userEvent.setup>;

async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

describe('catalog journey', () => {
  it('a teacher builds and shares a course that a student completes', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({ signerFor: (id) => device.keys.get(id) });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    // Teacher sets up the organisation and a student invite
    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await user.click(await screen.findByRole('link', { name: 'Organisation' }));
    await user.click(await screen.findByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;

    // Course with a lesson, a text block and a quiz
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    const create = await screen.findByRole('form', { name: 'New course' });
    await user.type(within(create).getByLabelText('Title'), 'Web basics');
    await user.click(within(create).getByRole('button', { name: 'Create' }));
    await screen.findByRole('heading', { name: 'Edit course' });
    await user.type(screen.getByLabelText('Lesson title'), 'HTTP');
    await user.click(screen.getByRole('button', { name: 'Add lesson' }));
    await screen.findByRole('heading', { name: 'Edit lesson' });
    await user.click(screen.getByRole('button', { name: 'Add text' }));
    await user.type(screen.getByLabelText('Text (Markdown)'), 'HTTPS uses TLS.');
    await user.click(screen.getByRole('button', { name: 'Save lesson' }));
    await screen.findByText('Saved');
    await user.click(screen.getByRole('button', { name: 'Add quiz' }));
    const quiz = screen.getByRole('form', { name: 'Add quiz' });
    await user.type(within(quiz).getByLabelText('Exercise title'), 'Ports');
    await user.type(within(quiz).getByLabelText('Question'), 'HTTPS port?');
    await user.type(within(quiz).getByLabelText(/Choices/), '*443{enter}80');
    await user.click(within(quiz).getByRole('button', { name: 'Save exercise' }));
    await screen.findByText('(quiz)');

    // Publish and share with the whole organisation
    await user.click(screen.getByRole('link', { name: /Edit course/ }));
    await user.click(await screen.findByRole('button', { name: 'Publish' }));
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await screen.findByText(/Everyone in the organisation · View/);

    // A student joins and learns
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Sara');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(await screen.findByRole('link', { name: 'Web basics' }));
    expect(screen.queryByRole('link', { name: 'Edit course' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('link', { name: 'Start' }));
    expect(await screen.findByText('HTTPS uses TLS.')).toBeInTheDocument();
    const complete = screen.getByRole('button', { name: 'Mark lesson as complete' });
    expect(complete).toBeDisabled();

    await user.click(screen.getByLabelText('80'));
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    expect(await screen.findByText('Not yet, score 0%. Try again.')).toBeInTheDocument();
    await user.click(screen.getByLabelText('443'));
    await user.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(complete).toBeEnabled());
    await user.click(complete);
    expect(await screen.findByText('Lesson completed')).toBeInTheDocument();

    expect(
      runtime
        .log()
        .some((e) => e.event.type === 'catalog.course.completed' && e.event.actor !== undefined),
    ).toBe(true);
    await user.click(screen.getByRole('link', { name: '← Web basics' }));
    expect(await screen.findByText('Course completed')).toBeInTheDocument();
  });
});
