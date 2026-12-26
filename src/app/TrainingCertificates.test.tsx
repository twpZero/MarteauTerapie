import { screen, waitFor, within } from '@testing-library/react';
import { accessDrafts } from '@/modules/access';
import { catalogDrafts as cat } from '@/modules/catalog';
import { classroomDrafts as c } from '@/modules/classroom';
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

    window.location.hash = '#/time?from=2026-01-05&to=2026-01-09';
    const card = await screen.findByRole('region', { name: 'Certificates for a training' });
    await user.selectOptions(screen.getByLabelText('Group'), 'Blue team');
    await user.click(
      within(card).getByRole('link', { name: 'Certificates for the sessions of Blue team' }),
    );

    await screen.findByRole('heading', { name: 'Certificates for the sessions of Blue team' });
    const title = screen.getByLabelText(/^Title of the training/);
    expect(title).toHaveValue('Blue team');
    await user.clear(title);
    await user.type(title, 'SOC bootcamp (3 days)');
    const table = screen.getByRole('table', { name: 'Certificates issued' });
    expect(
      within(table)
        .getAllByRole('row')
        .map((r) => r.textContent),
    ).toEqual([
      'LearnerHours followedDatesModalityCertificate',
      expect.stringMatching(/^Sam No legal name2 h 00.*In personTo sign$/),
      expect.stringMatching(/^Sara9 h 00.*In personTo sign$/),
    ]);
    await user.click(screen.getByRole('button', { name: 'Sign the 2 certificates' }));
    expect(
      await within(table).findByRole('link', { name: 'Signed certificate of Sara' }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Sign the/ })).not.toBeInTheDocument();

    expect(certificatesOf(runtime.state, tenant, sam)).toMatchObject([
      { group: 'blue', minutes: 120, from: '2026-01-05', to: '2026-01-05' },
    ]);
    expect(certificatesOf(runtime.state, tenant, sara)).toMatchObject([
      {
        group: 'blue',
        title: 'SOC bootcamp (3 days)',
        from: '2026-01-05',
        to: '2026-01-07',
        minutes: 540,
        modality: 'inPerson',
        employer: 'ACME Academy',
        learnerName: 'Sara Martin',
        signatoryName: 'Tom',
      },
    ]);

    // Her certificate, printed with the training's title
    await user.click(within(table).getByRole('link', { name: 'Signed certificate of Sara' }));
    const sheet = await screen.findByRole('article', { name: 'Certificate of completion' });
    expect(sheet).toHaveTextContent('SOC bootcamp (3 days)');
    expect(sheet).toHaveTextContent('9 hours followed');
    expect(sheet).toHaveTextContent('Sara Martin');
    // Both were signed together, and print together
    window.location.hash = '#/certificates';
    await user.click(await screen.findByRole('link', { name: 'Print the 2 certificates' }));
    await waitFor(() =>
      expect(screen.getAllByRole('article', { name: 'Certificate of completion' })).toHaveLength(2),
    );
    // Her learning time lists it, and offers the training again
    window.location.hash = `#/time/${sara}?from=2026-01-05&to=2026-01-09`;
    expect(await screen.findByRole('link', { name: 'SOC bootcamp (3 days)' })).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Certificate for the sessions of Blue team' }),
    ).toBeInTheDocument();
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

    window.location.hash = `#/time/${sara}?from=2020-01-01&to=2099-12-31`;
    await user.click(
      await screen.findByRole('link', { name: 'Certificate for the path SOC analyst' }),
    );
    const sheet = await screen.findByRole('article', { name: 'Certificate of completion' });
    expect(sheet).toHaveTextContent('SOC analyst');
    expect(sheet).toHaveTextContent('2 hours followed');
    const details = screen.getByRole('table', { name: 'By course' });
    expect(within(details).getAllByRole('row')).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Sign the certificate' }));
    await screen.findByText(/^Signed electronically by Tom/);
    expect(certificatesOf(runtime.state, tenant, sara)).toMatchObject([
      { path: 'soc', minutes: 120, modality: 'distance' },
    ]);
  });
});
