import { screen, within } from '@testing-library/react';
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
        classification: 'internal',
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
    expect(summary).toHaveTextContent('Taught by a course1');
    const table = screen.getByRole('table', {
      name: 'Skills of Cyber Threat Intelligence Specialist and what teaches them',
    });
    expect(within(table).queryByRole('link', { name: 'Cyber threats' })).toBeNull();
    expect(within(table).getByRole('link', { name: 'Cyber threat actors' })).toBeInTheDocument();

    // Every skill, the taught ones last, with their courses
    await user.click(screen.getByLabelText('Every skill'));
    const rows = within(table).getAllByRole('row');
    expect(rows.at(-1)).toHaveTextContent(/Cyber threats.*Threats 101 \(draft\)/);

    // For the group: what it already started, least started first
    await user.click(screen.getByLabelText('Only the gaps'));
    await user.selectOptions(screen.getByLabelText('For a group'), 'Blue team');
    const actors = within(table).getByRole('link', { name: 'Cyber threat actors' }).closest('tr')!;
    expect(actors).toHaveTextContent('1 of 1');
    expect(within(table).getAllByRole('row').at(-1)).toBe(actors);

    // Two gaps become a draft course aligned with them
    await user.click(within(table).getByLabelText('Choose Cyber threat actors'));
    const second = within(table).getAllByRole('checkbox')[1]!;
    await user.click(second);
    const chosen = screen.getByRole('region', { name: '2 skills chosen' });
    expect(
      within(chosen).getByRole('button', { name: /^Plan a session on them for Blue team/ }),
    ).toBeInTheDocument();
    await user.type(within(chosen).getByLabelText('Course title'), 'Threat intel basics');
    await user.click(
      within(chosen).getByRole('button', { name: 'Draft a course for these 2 skills' }),
    );
    expect(await screen.findByRole('heading', { name: 'Edit course' })).toBeInTheDocument();
    expect(screen.getByLabelText('Title')).toHaveValue('Threat intel basics');
    const align = screen.getByRole('region', { name: 'Competencies granted' });
    expect(within(align).getAllByText(/level 1, 10 points/)).toHaveLength(2);
    expect(within(align).getByText(/Cyber threat actors/)).toBeInTheDocument();

    // Learners have no such page
    await switchTo(user, 'Sara');
    window.location.hash = '#/catalog/gaps';
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
  });
});
