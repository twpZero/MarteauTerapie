import { screen, within } from '@testing-library/react';
import {
  acmeWith,
  createGroup,
  importFrameworks,
  scheduleSession,
  startApp,
} from './testing/journey';

describe('group coverage', () => {
  it('shows who reached what and plans a session on the gaps', async () => {
    const { user } = await startApp();
    await acmeWith(user, ['Sara', 'Sam']);
    await createGroup(user, 'Blue team', ['Sara', 'Sam']);
    await importFrameworks(user);
    await user.click(screen.getByRole('link', { name: 'Home' }));
    await user.click(await screen.findByRole('button', { name: 'Enable' }));
    await scheduleSession(user, 'Incident drill', 'Blue team', [
      { search: 'under pressure', item: 'Work under pressure' },
    ]);
    // Sara gets two levels on Work under pressure
    const grid = within(screen.getByRole('region', { name: 'Rate aptitudes' })).getByRole('table');
    await user.click(within(grid).getByRole('button', { name: /^Work under pressure, Sara/ }));
    await user.keyboard('4');
    await user.click(screen.getByRole('button', { name: 'Save 1 rating' }));
    await screen.findByText('Ratings saved.');

    await user.click(screen.getByRole('link', { name: 'Skills' }));
    await user.click(await screen.findByRole('link', { name: 'Group coverage' }));
    await user.selectOptions(await screen.findByLabelText('Show'), 'Cyber Incident Responder');
    expect(screen.getByRole('link', { name: "See the group's forge" })).toHaveAttribute(
      'href',
      expect.stringMatching(/^#\/competencies\/forge\?group=/),
    );
    expect(screen.getByLabelText('Group')).toHaveDisplayValue('Blue team');
    const table = screen.getByRole('table');
    const pressure = within(table).getByRole('row', { name: /Work under pressure/ });
    expect(within(pressure).getByText('Sara: level 2 of 5')).toBeInTheDocument();
    expect(within(pressure).getByText('Sam: level 0 of 5')).toBeInTheDocument();
    expect(within(pressure).getByText('1 / 2')).toBeInTheDocument();
    expect(pressure).not.toHaveClass('gap');

    // Every other item is a gap
    const items = within(table).getAllByRole('checkbox').length;
    expect(screen.getByText(`${items - 1} gaps: fewer than 50% reached the first level.`));
    await user.click(screen.getByRole('button', { name: 'Select the gaps' }));
    expect(within(pressure).getByRole('checkbox')).not.toBeChecked();
    await user.click(within(pressure).getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: `Plan a session on ${items} skills` }));

    // The session form opens for the group, with the skills as its focus
    const form = await screen.findByRole('form', { name: 'Schedule a session' });
    expect(within(form).getByLabelText('Blue team')).toBeChecked();
    expect(within(form).getByLabelText('Remove Work under pressure')).toBeChecked();
    expect(within(form).getAllByLabelText(/^Remove /)).toHaveLength(items);

    // Trainer skills: nobody is enrolled yet
    await user.click(screen.getByRole('link', { name: 'Skills' }));
    await user.click(await screen.findByRole('link', { name: 'Group coverage' }));
    await user.selectOptions(await screen.findByLabelText('Show'), 'Trainer skills (stars)');
    expect(screen.queryByLabelText('Group')).not.toBeInTheDocument();
    expect(screen.getByText(/Nothing to show/)).toBeInTheDocument();
  });

  it('is for staff only', async () => {
    const { user } = await startApp();
    await acmeWith(user, ['Sara']);
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    window.location.hash = '#/competencies/coverage';
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
  });
});
