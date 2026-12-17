import { screen, waitFor, within } from '@testing-library/react';
import { catalogDrafts } from '@/modules/catalog';
import { competencyDrafts as d, ecsfItemId } from '@/modules/competency';
import { identityOf } from '@/modules/identity';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, createGroup, importFrameworks, startApp, switchTo } from './testing/journey';

describe('what the catalog misses', () => {
  it('lists the skills no course teaches and drafts a course for some of them', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await importFrameworks(user);
    await createGroup(user, 'Blue team', ['Sara']);
    const tenant = Object.values(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const id = (name: string) =>
      Object.keys(tenant.members).find((u) => users[u]?.displayName === name)!;
    const tom = id('Tom');
    const threats = ecsfItemId('knowledge', 'Cyber threats');
    await runtime.dispatch(
      catalogDrafts.createCourse(tom, tenant.id, 'c1', {
        title: 'Threats 101',
      }),
    );
    await runtime.dispatch(
      d.align(tom, tenant.id, { kind: 'course', id: 'c1' }, threats, { level: 1, points: 10 }),
    );
    await runtime.dispatch(
      d.grant(tom, tenant.id, ecsfItemId('knowledge', 'Cyber threat actors'), id('Sara'), {
        level: 1,
      }),
    );

    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(await screen.findByRole('link', { name: 'What the catalog misses' }));
    await user.selectOptions(
      await screen.findByLabelText('Job profile or area'),
      'Cyber Threat Intelligence Specialist',
    );
    const summary = screen.getByLabelText('Coverage');
    expect(summary).toHaveTextContent('Every level taught0');
    expect(summary).toHaveTextContent('Some levels only1');
    const table = screen.getByRole('table', {
      name: 'Skills of Cyber Threat Intelligence Specialist and what teaches them',
    });
    const head = (name: string) =>
      within(table)
        .queryAllByRole('rowheader')
        .find((h) => h.querySelector('a')?.textContent === name) ?? null;
    const row = (name: string) => head(name)!.closest('tr')!;
    // A course teaching the basics leaves the higher levels missing
    expect(row('Cyber threats')).toHaveTextContent(/Up to level 1 of 5 \(\w+/);
    // What a skill builds on, and how far that is taught
    expect(row('Cyber threat actors')).toHaveTextContent(
      /None of 5 levels.*Cyber threats level 1\/5/,
    );

    await user.click(screen.getByLabelText('Not taught at all'));
    expect(head('Cyber threats')).toBeNull();
    expect(head('Cyber threat actors')).toBeInTheDocument();

    // Every skill, the taught ones last, with their courses
    await user.click(screen.getByLabelText('Every skill'));
    const rows = within(table).getAllByRole('row');
    expect(rows.at(-1)).toHaveTextContent(/Cyber threats.*Threats 101 \(draft\)/);

    // For the group: what it already started, least started first
    await user.click(screen.getByLabelText('Not taught at all'));
    await user.selectOptions(screen.getByLabelText('For a group'), 'Blue team');
    const actors = row('Cyber threat actors');
    expect(actors).toHaveTextContent('1 of 1');
    expect(within(table).getAllByRole('row').at(-1)).toBe(actors);

    // Chosen gaps, with the untaught skills they build on offered too
    await user.click(within(table).getByLabelText('Choose Cyber threat actors'));
    const shaky = within(table)
      .getAllByRole('row')
      .find((r) =>
        [...r.querySelectorAll('.foundations li')].some(
          (li) =>
            li.querySelector('.tag--warn') && !li.textContent!.startsWith('Cyber threat actors'),
        ),
      )!;
    await user.click(within(shaky).getByRole('checkbox'));
    let chosen = screen.getByRole('region', { name: '2 skills chosen' });
    expect(
      within(chosen).getByRole('button', { name: /^Plan a session on them for Blue team/ }),
    ).toBeInTheDocument();
    expect(chosen).toHaveTextContent(/builds? on ha(s|ve) no course yet/);
    await user.click(within(chosen).getByRole('button', { name: /^Add (it|them) to the choice$/ }));
    chosen = screen.getByRole('region', { name: /^\d+ skills chosen$/ });
    expect(within(chosen).queryByRole('button', { name: /to the choice/ })).toBeNull();
    const count = Number(/\d+/.exec(within(chosen).getByRole('heading').textContent!)![0]);
    expect(count).toBeGreaterThan(2);

    // A skill taught up to level 1 is drafted at level 2
    await user.click(screen.getByLabelText('Every skill'));
    await user.click(within(table).getByLabelText('Choose Cyber threats'));
    chosen = screen.getByRole('region', { name: `${count + 1} skills chosen` });
    await user.type(within(chosen).getByLabelText('Course title'), 'Threat intel basics');
    await user.click(
      within(chosen).getByRole('button', {
        name: `Draft a course for these ${count + 1} skills`,
      }),
    );
    expect(await screen.findByRole('heading', { name: 'Edit course' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Threat intel basics');
    const align = screen.getByRole('region', { name: 'Competencies granted' });
    expect(within(align).getAllByText(/level 1, 10 points/)).toHaveLength(count);
    expect(within(align).getByText(/Cyber threat actors/)).toBeInTheDocument();
    expect(
      within(align)
        .getByText(/level 2, 10 points/)
        .closest('li'),
    ).toHaveTextContent(/^Cyber threats/);

    // Learners have no such page
    await switchTo(user, 'Sara');
    // Switching profiles goes home once it settles: ask for the page until it answers.
    await waitFor(
      () => {
        if (window.location.hash !== '#/catalog/gaps') window.location.hash = '#/catalog/gaps';
        expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
      },
      { timeout: 10_000 },
    );
  });
});
