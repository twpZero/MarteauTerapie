import { screen, waitFor, within } from '@testing-library/react';
import { catalogDrafts, catalogOf } from '@/modules/catalog';
import { alignmentsFor, competencyDrafts as d, ecsfItemId } from '@/modules/competency';
import { identityOf } from '@/modules/identity';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, importFrameworks, openPage, startApp, switchTo } from './testing/journey';

const exploit = ecsfItemId('know-how', 'Identify and exploit vulnerabilities');
const tools = ecsfItemId('know-how', 'Use penetration testing tools effectively');

describe('exercises from real work', () => {
  it('turns a deliverable part and a main task into practical lessons aligned with know-how', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await importFrameworks(user);
    const tenant = Object.values(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const tom = Object.keys(tenant.members).find((u) => users[u]?.displayName === 'Tom')!;
    // A course already teaches exploitation up to level 2
    await runtime.dispatch(catalogDrafts.createCourse(tom, tenant.id, 'c1', { title: 'Exploits' }));
    await runtime.dispatch(
      d.align(tom, tenant.id, { kind: 'course', id: 'c1' }, exploit, { level: 2, points: 10 }),
    );

    // From the gaps page, the job profile carries over
    await openPage(user, 'What the catalog misses');
    await user.selectOptions(
      await screen.findByLabelText('Job profile or area'),
      'Penetration Tester',
    );
    await user.click(screen.getByRole('link', { name: 'Turn real work into exercises →' }));
    expect(await screen.findByRole('heading', { name: 'Exercises from real work' })).toBeVisible();
    expect(screen.getByLabelText('Job profile')).toHaveDisplayValue('Penetration Tester');
    expect(screen.getByRole('heading', { name: 'Penetration Testing Report' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Main tasks' })).toBeVisible();
    expect(screen.getByText(/CC BY 4\.0/)).toBeInTheDocument();

    // One part of a deliverable
    await user.click(screen.getByRole('button', { name: 'Attack paths and exploitation' }));
    const form = await screen.findByRole('form', { name: 'New practical lesson' });
    expect(form).toHaveTextContent('Deliverable: Penetration Testing Report: Attack paths');
    const box = (name: RegExp) => within(form).getByRole('checkbox', { name });
    expect(box(/^Identify and exploit vulnerabilities/)).toBeChecked();
    expect(box(/^Identify and exploit vulnerabilities/).closest('label')).toHaveTextContent(
      'Up to level 2 of 5',
    );
    expect(box(/^Develop code, scripts and programmes/)).not.toBeChecked();
    expect(box(/^Develop code, scripts and programmes/).closest('label')).toHaveTextContent(
      'No course yet',
    );
    await user.click(box(/^Develop code, scripts and programmes/));
    expect(within(form).getByLabelText('Lesson title')).toHaveValue(
      'Penetration Testing Report: Attack paths and exploitation',
    );
    await user.click(within(form).getByRole('button', { name: 'Create the lesson' }));
    expect(await screen.findByRole('heading', { name: 'Edit lesson' })).toBeVisible();

    const catalog = () => catalogOf(runtime.state);
    const course = Object.values(catalog().courses).find(
      (c) => c.title === 'Real work: Penetration Tester',
    )!;
    expect(course.lessons).toHaveLength(1);
    const lesson = catalog().lessons[course.lessons[0]!]!;
    expect(lesson.title).toBe('Penetration Testing Report: Attack paths and exploitation');
    const brief = (lesson.blocks[0] as { markdown: string }).markdown;
    expect(brief).toContain('**Real work** · Penetration Tester (ECSF)');
    expect(brief).toContain('### What to produce');
    expect(brief).toContain('- Attack paths and exploitation');
    expect(brief).toMatch(/- Identify and exploit vulnerabilities: level 3 of 5 \(\w+/);
    expect(brief).toContain('ask for a review of these skills on the Feedback page');
    const aligned = () =>
      Object.fromEntries(
        alignmentsFor(runtime.state, tenant.id, { kind: 'course', id: course.id }).map((a) => [
          a.competency,
          a.level,
        ]),
      );
    // Aimed at the first level no course teaches yet
    expect(aligned()).toMatchObject({
      [exploit]: 3,
      [ecsfItemId('know-how', 'Develop code, scripts and programmes')]: 1,
    });

    // A main task, added to the same course: skills it already has keep their level
    await openPage(user, 'Exercises from real work');
    await user.selectOptions(await screen.findByLabelText('Job profile'), 'Penetration Tester');
    await user.click(
      screen.getByRole('button', { name: 'Deploy penetration testing tools and test programs' }),
    );
    const second = await screen.findByRole('form', { name: 'New practical lesson' });
    expect(second).toHaveTextContent('Task: Deploy penetration testing tools');
    expect(
      within(second).getByRole('checkbox', { name: /^Use penetration testing tools/ }),
    ).toBeChecked();
    await user.selectOptions(
      within(second).getByLabelText('Add it to'),
      'Real work: Penetration Tester',
    );
    await user.click(within(second).getByRole('button', { name: 'Create the lesson' }));
    await screen.findByRole('heading', { name: 'Edit lesson' });
    await waitFor(() => expect(catalog().courses[course.id]!.lessons).toHaveLength(2));
    const task = catalog().lessons[catalog().courses[course.id]!.lessons[1]!]!;
    const taskBrief = (task.blocks[0] as { markdown: string }).markdown;
    expect(taskBrief).toContain('### What to do');
    expect(taskBrief).toContain(
      '### What this work feeds\n\n- Vulnerability Assessment Results Report',
    );
    expect(aligned()[tools]).toBe(1);
    expect(aligned()[ecsfItemId('know-how', 'Develop code, scripts and programmes')]).toBe(1);

    // Learners neither see the page in the menu nor open it
    await switchTo(user, 'Sara');
    await waitFor(() =>
      expect(
        within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', {
          name: /Teach/,
        }),
      ).not.toBeInTheDocument(),
    );
    // Switching profiles goes home once it settles: ask for the page until it answers.
    await waitFor(
      () => {
        if (window.location.hash !== '#/catalog/work') window.location.hash = '#/catalog/work';
        expect(screen.getByRole('heading', { name: '404' })).toBeInTheDocument();
      },
      { timeout: 10_000 },
    );
  });

  it('says when no key skills are imported, and works in French', async () => {
    const { user } = await startApp();
    await acmeWith(user, []);
    await openPage(user, 'Exercises from real work');
    await user.click(
      await screen.findByRole('button', { name: 'The whole deliverable: Incident Response Plan' }),
    );
    const form = await screen.findByRole('form', { name: 'New practical lesson' });
    expect(form).toHaveTextContent('Import the ECSF key skills to link this work to know-how.');
    expect(within(form).queryByRole('checkbox')).not.toBeInTheDocument();
    // Choosing another profile closes the form
    await user.selectOptions(
      screen.getByLabelText('Job profile'),
      'Digital Forensics Investigator',
    );
    expect(screen.queryByRole('form', { name: 'New practical lesson' })).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Language'), 'fr');
    expect(await screen.findByRole('heading', { name: 'Exercices tirés du métier' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Procès-verbal de collecte' })).toBeVisible();
    await user.click(
      screen.getByRole('button', {
        name: 'Identifier, récupérer, extraire, documenter et analyser les preuves numériques',
      }),
    );
    expect(await screen.findByRole('form', { name: 'Nouvelle leçon pratique' })).toHaveTextContent(
      'Tâche : Identifier, récupérer',
    );
  });
});
