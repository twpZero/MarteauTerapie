import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { accessDrafts } from '@/modules/access';
import { assessmentDrafts } from '@/modules/assessment';
import { catalogDrafts as cat } from '@/modules/catalog';
import { classroomDrafts as c } from '@/modules/classroom';
import { competencyDrafts, ecsfFramework, ecsfItemId, ecsfSkills } from '@/modules/competency';
import { groupDrafts } from '@/modules/groups';
import { identityOf } from '@/modules/identity';
import { tenancyDrafts, tenancyOf } from '@/modules/tenancy';
import { certificatesOf, timekeepingDrafts as tk } from '@/modules/timekeeping';
import { acmeWith, startApp } from './testing/journey';

const at = (day: string, time: string) => `2026-01-${day}T${time}:00.000Z`;

describe('training certificates', () => {
  afterEach(() => vi.useRealTimers());

  it('certifies a group’s three days of sessions, one certificate per learner', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(at('05', '07:00')));
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara', 'Sam']);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const named = (name: string) =>
      Object.keys(org.members).find((u) => users[u]?.displayName === name)!;
    const tom = Object.values(org.members).find((m) => m.roles.includes('owner'))!.userId;
    const [sara, sam] = [named('Sara'), named('Sam')];
    await runtime.dispatch(tk.provider(tom, tenant, { name: 'ACME Academy', signatory: 'Tom' }));
    await runtime.dispatch(groupDrafts.create(tom, tenant, 'blue', 'Blue team'));
    for (const u of [sara, sam])
      await runtime.dispatch(groupDrafts.addMember(tom, tenant, 'blue', u));
    for (const day of ['05', '06', '07']) {
      await runtime.dispatch(
        c.schedule(tom, tenant, `d${day}`, {
          title: `Bootcamp day ${day}`,
          groups: ['blue'],
          start: at(day, '09:00'),
          end: at(day, '12:00'),
          meeting: { kind: 'none' },
        }),
      );
    }
    vi.setSystemTime(new Date(at('09', '10:00')));
    for (const day of ['05', '06', '07'])
      await runtime.dispatch(c.mark(tom, tenant, `d${day}`, { learner: sara, status: 'present' }));
    // Sam left an hour early on the first day and missed the second
    await runtime.dispatch(
      c.mark(tom, tenant, 'd05', { learner: sam, status: 'present', minutesLeftEarly: 60 }),
    );
    await runtime.dispatch(c.mark(tom, tenant, 'd06', { learner: sam, status: 'absent' }));
    // Sara's legal name is known, Sam's is not
    await runtime.dispatch(tenancyDrafts.setLegalName(tom, tenant, sara, 'Sara Martin'));

    // The class is over: one tap from the wrap-up
    window.location.hash = '#/sessions/d07/wrap-up';
    const sams = await screen.findByRole('group', { name: 'Attendance of Sam' });
    await user.click(within(sams).getByRole('button', { name: 'Absent' }));
    await user.click(await screen.findByRole('link', { name: 'Prepare certificates' }));
    await screen.findByRole('heading', { name: 'Check the certificates' });
    // The three days are ticked, everyone is there, with their own hours
    for (const day of ['05', '06', '07'])
      expect(
        screen.getByRole('checkbox', { name: new RegExp(`Bootcamp day ${day}`) }),
      ).toBeChecked();
    const people = screen.getByRole('list', { name: 'People' });
    expect(within(people).getByRole('checkbox', { name: 'Sara' })).toBeChecked();
    const lines = within(people).getAllByRole('listitem');
    expect(lines[0]).toHaveTextContent(/^Sam2 h 00.*In person.*No legal name/);
    expect(lines[1]).toHaveTextContent(/^Sara9 h 00.*In person/);
    // Her employer isn't his
    const employer = screen.getByLabelText('Employer of Sara');
    expect(employer).toHaveValue('ACME Academy');
    await user.clear(employer);
    await user.type(employer, 'Globex');
    const title = screen.getByLabelText('Title of the training');
    expect(title).toHaveValue('Blue team');
    await user.clear(title);
    await user.type(title, 'SOC bootcamp (3 days)');
    // Unticked, a day no longer counts; ticked again, it does
    const third = screen.getByRole('checkbox', { name: /Bootcamp day 07/ });
    await user.click(third);
    expect(within(people).getAllByRole('listitem')[1]).toHaveTextContent(/^Sara6 h 00/);
    await user.click(third);
    await user.click(screen.getByRole('button', { name: 'Sign the 2 certificates' }));

    // Both print together
    await waitFor(() =>
      expect(screen.getAllByRole('article', { name: 'Certificate of completion' })).toHaveLength(2),
    );
    expect(certificatesOf(runtime.state, tenant, sam)).toMatchObject([
      { sessions: ['d05'], minutes: 120, from: '2026-01-05', to: '2026-01-05' },
    ]);
    const [hers] = certificatesOf(runtime.state, tenant, sara);
    expect(hers).toMatchObject({
      title: 'SOC bootcamp (3 days)',
      sessions: ['d05', 'd06', 'd07'],
      courses: [],
      from: '2026-01-05',
      to: '2026-01-07',
      minutes: 540,
      modality: 'inPerson',
      employer: 'Globex',
      learnerName: 'Sara Martin',
      signatoryName: 'Tom',
    });

    // Asked again, everyone is already certified; links to the old screens still work
    window.location.hash = '#/time/training?group=blue&from=2026-01-05&to=2026-01-09';
    expect(await screen.findByRole('link', { name: 'Signed certificate of Sara' })).toHaveAttribute(
      'href',
      `#/certificates/${hers!.id}`,
    );
    expect(screen.getByRole('checkbox', { name: 'Sara' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /^Sign the/ })).toBeDisabled();
    window.location.hash = `#/time/training?id=${hers!.id}`;
    expect(await screen.findAllByText('9 hours followed')).toHaveLength(2);

    vi.setSystemTime(new Date(at('09', '11:00')));
    // Correcting starts from what was signed, for her alone
    await user.click(screen.getByRole('link', { name: 'Correct' }));
    await screen.findByRole('heading', { name: 'Correct a certificate' });
    expect(screen.queryByRole('checkbox', { name: 'Sam' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Title of the training')).toHaveValue('SOC bootcamp (3 days)');
    const again = screen.getByLabelText('Employer of Sara');
    expect(again).toHaveValue('Globex');
    await user.clear(again);
    await user.type(again, 'Initech');
    await user.click(screen.getByRole('button', { name: 'Sign the certificate' }));
    await waitFor(() =>
      expect(certificatesOf(runtime.state, tenant, sara)[0]).toMatchObject({
        employer: 'Initech',
        replaces: hers!.id,
      }),
    );
  });

  it('lists what is ready, and finds any other training', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(at('05', '07:00')));
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara', 'Sam']);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const tom = Object.values(org.members).find((m) => m.roles.includes('owner'))!.userId;
    const sara = Object.keys(org.members).find((u) => users[u]?.displayName === 'Sara')!;
    await runtime.dispatch(tk.provider(tom, tenant, { name: 'ACME Academy', signatory: 'Tom' }));

    // A one-to-one with Sara, invited by name
    window.location.hash = '#/sessions';
    await user.click(await screen.findByRole('button', { name: 'Schedule a session' }));
    const form = screen.getByRole('form', { name: 'Schedule a session' });
    await user.type(within(form).getByLabelText('Title'), 'Coaching');
    fireEvent.change(within(form).getByLabelText('Date'), { target: { value: '2026-01-06' } });
    await user.selectOptions(within(form).getByLabelText('Invite someone by name'), 'Sara');
    await user.click(within(form).getByRole('button', { name: 'Schedule a session' }));
    await screen.findByRole('heading', { level: 1, name: 'Coaching' });
    const id = window.location.hash.split('/').at(-1)!;
    vi.setSystemTime(new Date(at('09', '10:00')));
    await runtime.dispatch(c.mark(tom, tenant, id, { learner: sara, status: 'present' }));

    window.location.hash = '#/certificates';
    await user.click(
      await screen.findByRole('link', { name: 'Check the certificates for Coaching' }),
    );
    expect(await screen.findByText('Preview')).toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Certificate of completion' })).toHaveTextContent(
      '2 hours followed',
    );
    expect(screen.getByRole('article', { name: 'End-of-training attestation' })).toHaveTextContent(
      'What was learnt was not assessed.',
    );

    // Another way in: search, from the profile or the certificates page
    window.location.hash = `#/certificates/new?learner=${sara}`;
    await screen.findByRole('heading', { name: 'Certify a training of Sara' });
    const search = screen.getByRole('searchbox', { name: 'Another training' });
    await user.type(search, 'nothing like it');
    expect(screen.getByText('No training matches.')).toBeInTheDocument();
    await user.clear(search);
    await user.type(search, 'coach');
    expect(screen.getByRole('link', { name: 'Coaching' })).toHaveAttribute(
      'href',
      `#/certificates/new?session=${id}&learner=${sara}`,
    );
  });

  it('lets a trainer prepare, and an owner sign or send back', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(at('05', '07:00')));
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Tina', 'Sara']);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const named = (name: string) =>
      Object.keys(org.members).find((u) => users[u]?.displayName === name)!;
    const tom = Object.values(org.members).find((m) => m.roles.includes('owner'))!.userId;
    const [tina, sara] = [named('Tina'), named('Sara')];
    await runtime.dispatch(tk.provider(tom, tenant, { name: 'ACME Academy', signatory: 'Tom' }));
    await runtime.dispatch(tenancyDrafts.setRoles(tom, tenant, tina, ['teacher']));
    await runtime.dispatch(
      c.schedule(tina, tenant, 'drill', {
        title: 'Incident drill',
        groups: [],
        learners: [sara],
        start: at('05', '09:00'),
        end: at('05', '12:00'),
        meeting: { kind: 'none' },
      }),
    );
    vi.setSystemTime(new Date(at('06', '10:00')));
    await runtime.dispatch(c.mark(tina, tenant, 'drill', { learner: sara, status: 'present' }));
    // What she showed goes on her attestation
    await runtime.dispatch(competencyDrafts.importFramework(tom, tenant, ecsfFramework));
    await runtime.dispatch(competencyDrafts.importFramework(tom, tenant, ecsfSkills));
    const pressure = ecsfItemId('soft', 'Work under pressure');
    await runtime.dispatch(
      assessmentDrafts.rate(tina, tenant, 'drill', { learner: sara, ratings: { [pressure]: 3 } }),
    );
    const as = (name: string) => user.selectOptions(screen.getByLabelText('Profile'), name);

    // Tina checks and sends: she can't sign
    await as('Tina');
    window.location.hash = '#/sessions/drill/wrap-up';
    await user.click(await screen.findByRole('link', { name: 'Prepare certificates' }));
    const employer = await screen.findByLabelText('Employer of Sara');
    await user.clear(employer);
    await user.type(employer, 'Globex');
    expect(screen.queryByRole('button', { name: /^Sign/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Send for signature' }));
    const sent = await screen.findByRole('region', { name: 'Sent for signature' });
    expect(sent).toHaveTextContent('waiting for a signature');

    // Tom finds it on his home page, and sends it back
    await as('Tom');
    window.location.hash = '#/';
    await user.click(
      await screen.findByRole('link', {
        name: 'Sign: Incident drill: 1 certificate to sign, prepared by Tina',
      }),
    );
    expect(await screen.findByRole('note')).toHaveTextContent('Prepared by Tina');
    expect(screen.getByLabelText('Employer of Sara')).toHaveValue('Globex');
    await user.click(screen.getByText('Send back…'));
    await user.type(screen.getByLabelText('What to change'), 'Use the full title');
    await user.click(screen.getByRole('button', { name: 'Send back' }));
    await screen.findByRole('heading', { level: 1, name: 'Certificates' });
    expect(screen.queryByRole('region', { name: 'To sign' })).not.toBeInTheDocument();

    // It comes back to Tina with his note
    await as('Tina');
    window.location.hash = '#/';
    await user.click(await screen.findByRole('link', { name: /^Fix: .*Use the full title$/ }));
    const title = await screen.findByLabelText('Title of the training');
    await user.clear(title);
    await user.type(title, 'Incident response drill');
    await user.click(screen.getByRole('button', { name: 'Send again' }));

    await as('Tom');
    window.location.hash = '#/certificates';
    const toSign = await screen.findByRole('region', { name: 'To sign' });
    await user.click(within(toSign).getByRole('link', { name: /^Check and sign/ }));
    await user.click(await screen.findByRole('button', { name: 'Sign the certificate' }));
    await screen.findAllByText(/^Signed electronically by Tom/);
    expect(certificatesOf(runtime.state, tenant, sara)).toMatchObject([
      {
        title: 'Incident response drill',
        employer: 'Globex',
        minutes: 180,
        results: { skills: [{ id: pressure, rating: 3 }], checks: [] },
      },
    ]);
    const attestation = screen.getByRole('article', { name: 'End-of-training attestation' });
    expect(within(attestation).getByRole('row', { name: /Work under pressure/ })).toHaveTextContent(
      'Proficient',
    );
    // Results are the person's: the certificate can go alone to whoever pays
    await user.selectOptions(screen.getByLabelText('Documents'), 'Certificate only');
    expect(attestation).not.toBeInTheDocument();
    expect(screen.getByRole('article', { name: 'Certificate of completion' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Documents'), 'Attestation only');
    expect(
      screen.queryByRole('article', { name: 'Certificate of completion' }),
    ).not.toBeInTheDocument();
    window.location.hash = '#/certificates';
    await screen.findByRole('heading', { name: 'Issued' });
    expect(screen.queryByRole('region', { name: 'To sign' })).not.toBeInTheDocument();
  });

  it('certifies a training path, all its courses together', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const tom = Object.values(org.members).find((m) => m.roles.includes('owner'))!.userId;
    const sara = Object.keys(org.members).find((u) => users[u]?.displayName === 'Sara')!;
    await runtime.dispatch(tk.provider(tom, tenant, { name: 'ACME Academy', signatory: 'Tom' }));
    await runtime.dispatch(groupDrafts.create(tom, tenant, 'blue', 'Blue team'));
    await runtime.dispatch(groupDrafts.addMember(tom, tenant, 'blue', sara));
    for (const [course, lesson, minutes] of [
      ['web', 'w1', 90],
      ['net', 'n1', 30],
    ] as const) {
      await runtime.dispatch(cat.createCourse(tom, tenant, course, { title: course }));
      await runtime.dispatch(cat.createLesson(tom, tenant, course, lesson, lesson));
      await runtime.dispatch(
        cat.updateLesson(tom, tenant, lesson, { title: lesson, blocks: [], minutes }),
      );
      await runtime.dispatch(cat.publishCourse(tom, tenant, course));
      await runtime.dispatch(
        accessDrafts.grant(
          tom,
          tenant,
          { kind: 'course', id: course },
          { to: { kind: 'group', id: 'blue' }, permission: 'view' },
        ),
      );
      await runtime.dispatch(cat.completeLesson(sara, tenant, course, lesson));
    }
    await runtime.dispatch(
      cat.createPath(tom, tenant, 'soc', {
        title: 'SOC analyst',
        courses: ['web', 'net'],
      }),
    );

    window.location.hash = `#/time/${sara}/training?path=soc`;
    const sheet = await screen.findByRole('article', { name: 'Certificate of completion' });
    expect(sheet).toHaveTextContent('SOC analyst');
    expect(sheet).toHaveTextContent('2 hours followed');
    // One course less, one more
    const web = screen.getByRole('checkbox', { name: 'Self-paced work in web' });
    await user.click(web);
    expect(sheet).toHaveTextContent('0.5 hours followed');
    await user.click(web);
    await user.click(screen.getByRole('button', { name: 'Sign the certificate' }));
    await screen.findAllByText(/^Signed electronically by Tom/);
    expect(certificatesOf(runtime.state, tenant, sara)).toMatchObject([
      { title: 'SOC analyst', courses: ['web', 'net'], minutes: 120, modality: 'distance' },
    ]);
  });
});
