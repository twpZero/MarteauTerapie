import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';
import { openPage } from './testing/journey';

const html = '<!doctype html><html><head><title>Quest</title></head><body>Quest</body></html>';

/** What `parent.postMessage` from inside the game looks like to the lesson page. */
function report(frame: HTMLIFrameElement, data: unknown, source = frame.contentWindow) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data, source }));
  });
}

describe('games in lessons', () => {
  it('a teacher adds a game and a scored game; results grade the exercise', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({ signerFor: (id) => device.keys.get(id) });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText('Display name'), 'Tom');
    await user.click(screen.getByRole('button', { name: 'Create my profile' }));
    await user.type(await screen.findByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await openPage(user, 'Courses');
    const create = await screen.findByRole('form', { name: 'New course' });
    await user.type(within(create).getByLabelText('Title'), 'Ports');
    await user.click(within(create).getByRole('button', { name: 'Create' }));
    await user.type(await screen.findByLabelText('Lesson title'), 'Scanning');
    await user.click(screen.getByRole('button', { name: 'Add lesson' }));
    await screen.findByRole('heading', { name: 'Edit lesson' });

    // A game block, pasted, then tried in the editor
    await user.click(screen.getByRole('button', { name: 'Add game' }));
    const lesson = screen.getByRole('form', { name: 'Edit lesson' });
    await user.type(within(lesson).getByLabelText('Game title'), 'Port quest');
    await user.click(within(lesson).getByLabelText('Game HTML'));
    await user.paste(html);
    expect(within(lesson).getByText(/KB of 180 KB/)).toBeInTheDocument();
    await user.click(within(lesson).getByText('Instructions for Claude'));
    expect(within(lesson).getByText(/marteauterapie:result/)).toBeInTheDocument();
    await user.click(within(lesson).getByText('Try it'));
    expect(within(lesson).getByTitle('Port quest')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save lesson' }));
    await screen.findByText('Saved');

    // A scored game, uploaded as a file
    await user.click(screen.getByRole('button', { name: 'Add scored game' }));
    const builder = screen.getByRole('form', { name: 'Add scored game' });
    await user.type(within(builder).getByLabelText('Exercise title'), 'Scan race');
    const file = new File([html], 'quest.html', { type: 'text/html' });
    await user.upload(within(builder).getByLabelText('Game file (.html)'), file);
    expect(await within(builder).findByDisplayValue(html)).toBeInTheDocument();
    const pass = within(builder).getByLabelText('Score needed to pass (%)');
    await user.clear(pass);
    await user.type(pass, '60');
    await user.click(within(builder).getByRole('button', { name: 'Save exercise' }));
    await screen.findByText('(game)');

    // Played from the lesson page
    await user.click(screen.getByRole('link', { name: 'Preview' }));
    await screen.findByRole('heading', { name: 'Scanning' });
    const block = await screen.findByTitle('Port quest');
    expect(block).toHaveAttribute(
      'sandbox',
      'allow-scripts allow-forms allow-modals allow-pointer-lock',
    );
    expect(block.getAttribute('sandbox')).not.toContain('allow-same-origin');
    expect(block.getAttribute('srcdoc')).toMatch(/^<!doctype html><html><head><script>/);

    const race = (await screen.findByTitle('Scan race')) as HTMLIFrameElement;
    expect(screen.getByText('Score 60 or more to pass.')).toBeInTheDocument();
    // Messages from anything but the game's own frame are ignored.
    report(race, { type: 'marteauterapie:result', score: 100 }, window);
    report(race, { type: 'marteauterapie:result', score: 40 });
    expect(await screen.findByText('Not yet, score 40%. Try again.')).toBeInTheDocument();
    report(race, { type: 'marteauterapie:result', score: 75 });
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Passed'));
    expect(screen.getByText(/2 attempts/)).toBeInTheDocument();
    // Games often send the same result twice: one round, one attempt.
    report(race, { type: 'marteauterapie:result', score: 75 });
    expect(screen.getByText(/2 attempts/)).toBeInTheDocument();

    // Restart gives a fresh frame, and a new round counts again
    const restart = within(race.closest('figure')!).getByRole('button', { name: 'Restart' });
    await user.click(restart);
    const fresh = screen.getByTitle('Scan race') as HTMLIFrameElement;
    expect(fresh).not.toBe(race);
    report(fresh, { type: 'marteauterapie:result', score: 75 });
    expect(await screen.findByText(/3 attempts/)).toBeInTheDocument();
  });
});
