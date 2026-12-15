import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRuntime } from './createRuntime';
import { App } from './App';

describe('app shell', () => {
  it('records navigation as events and replays them', async () => {
    const runtime = createRuntime();
    await runtime.start();
    render(<App runtime={runtime} session={{ userId: 'guest', tenant: 'local' }} locale="en" />);

    await waitFor(() => expect(screen.getByTestId('view-count')).toHaveTextContent('1'));
    await userEvent.click(screen.getByRole('link', { name: 'Activity log' }));
    expect(await screen.findByRole('heading', { name: 'Activity log' })).toBeInTheDocument();
    await waitFor(() => expect(screen.getAllByText('navigation.page.viewed')).toHaveLength(2));

    fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } });
    expect(screen.getByTestId('state-snapshot')).toHaveTextContent('"views": {}');
  });

  it('switches language', async () => {
    const runtime = createRuntime();
    await runtime.start();
    render(<App runtime={runtime} session={{ userId: 'guest', tenant: 'local' }} locale="en" />);
    await userEvent.selectOptions(screen.getByRole('combobox'), 'fr');
    expect(screen.getByRole('link', { name: 'Accueil' })).toBeInTheDocument();
  });
});
