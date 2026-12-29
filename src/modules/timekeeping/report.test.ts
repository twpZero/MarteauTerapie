import { generateSymmetricKey, open, seal, type EventDraft } from '@/core';
import { catalogModule } from '../catalog';
import { gamificationModule } from '../gamification';
import { groupsModule } from '../groups';
import { accessModule } from '../access';
import { competencyModule } from '../competency';
import { classroomModule } from '../classroom';
import { assessmentModule } from '../assessment';
import { checkinModule } from '../checkin';
import { acme } from '../testing/org';
import { classroomDrafts as c, type SessionInput } from '../classroom';
import { tenancyDrafts } from '../tenancy';
import {
  fiscalYear,
  lastFiscalYear,
  reportErrors,
  roundTogether,
  timekeepingDrafts as d,
  timekeepingModule,
  yearlyReport,
  type CertificatePayload,
} from '.';

const NOW = Date.parse('2027-02-01T10:00:00.000Z');

const session = (day: string, hours: number, more: Partial<SessionInput> = {}): SessionInput => ({
  title: 'Drill',
  start: `${day}T08:00:00.000Z`,
  end: new Date(Date.parse(`${day}T08:00:00.000Z`) + hours * 3_600_000).toISOString(),
  meeting: { kind: 'none' },
  groups: [],
  ...more,
});

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    checkinModule,
    gamificationModule,
    timekeepingModule,
  ]);
  const key = await generateSymmetricKey('test');
  h.runtime.useVault({
    seal: async (event) => seal(event.payload, key),
    open: async (_tenant, sealed) => open(sealed, key),
  });
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const report = (year = 2026) => yearlyReport(h.runtime.state, 'acme', year, NOW);
  return { run, report };
}

it('knows accounting years that do not start in January', () => {
  expect(fiscalYear(2026)).toEqual({ from: '2026-01-01', to: '2026-12-31' });
  expect(fiscalYear(2028, 3)).toEqual({ from: '2027-03-01', to: '2028-02-29' });
  expect(lastFiscalYear('2027-02-01')).toBe(2026);
  expect(lastFiscalYear('2027-02-01', 7)).toBe(2026);
  expect(lastFiscalYear('2027-07-01', 7)).toBe(2027);
});

it('rounds hours so that lines add up to their total', () => {
  expect(roundTogether([90, 90, 90])).toEqual([2, 2, 1]);
  expect(roundTogether([20, 20, 20])).toEqual([1, 0, 0]);
  expect(roundTogether([])).toEqual([]);
});

it('counts the example of the notice: 12 trainees for 6 hours are 72 hours', async () => {
  const { run, report } = await setup();
  const people = Array.from({ length: 12 }, (_, i) => `p${i}`);
  for (const p of people)
    await run(tenancyDrafts.addGuest('olga', 'acme', p, { name: p, code: `code-${p}` }));
  await run(c.schedule('olga', 'acme', 's1', session('2026-05-04', 6, { learners: people })));
  for (const learner of people)
    await run(c.mark('olga', 'acme', 's1', { learner, status: 'present' }));
  const r = report();
  expect(r.total).toEqual({ people: 12, hours: 72 });
  expect(r.missing).toEqual({ trainers: 1, trainees: 12, trainings: 1 });
  expect(r.f1.every((l) => l.people === 0)).toBe(true);

  await run(
    d.report('olga', 'acme', 2026, {
      people: Object.fromEntries(people.map((p, i) => [p, i < 4 ? 'jobseeker' : 'employee'])),
      trainers: { olga: 'own' },
      trainings: { drill: { speciality: '326', objective: 'rncp', level: '5' } },
    }),
  );
  const said = report();
  expect(said.missing).toEqual({ trainers: 0, trainees: 0, trainings: 0 });
  expect(said.e).toEqual([
    { id: 'own', people: 1, hours: 6 },
    { id: 'contract', people: 0, hours: 0 },
  ]);
  expect(said.f1.filter((l) => l.people)).toEqual([
    { id: 'employee', people: 8, hours: 48 },
    { id: 'jobseeker', people: 4, hours: 24 },
  ]);
  expect(said.f3[0]).toEqual({ id: 'rncp', people: 12, hours: 72 });
  expect(said.levels[1]).toEqual({ id: '5', people: 12, hours: 72 });
  expect(said.f4).toEqual([{ id: '326', people: 12, hours: 72 }]);
  // The year after starts from those answers
  await run(c.schedule('olga', 'acme', 's2', session('2027-01-11', 2, { learners: ['p1'] })));
  await run(c.mark('olga', 'acme', 's2', { learner: 'p1', status: 'present' }));
  expect(report(2027).missing).toEqual({ trainers: 0, trainees: 0, trainings: 0 });
  // One answer changed a year keeps the others from the year before
  await run(d.report('olga', 'acme', 2027, { trainings: { drill: { level: '4' } } }));
  expect(report(2027).trainings[0]).toMatchObject({
    speciality: '326',
    objective: 'rncp',
    level: '4',
  });
  expect(report().trainings[0]).toMatchObject({ level: '5' });
  // Subcontracted work: part of F, or in G alone
  const partner = (to: 'to' | 'from') =>
    run(d.report('olga', 'acme', 2026, { trainings: { drill: { partner: to } } }));
  await partner('to');
  expect(report()).toMatchObject({ total: { hours: 72 }, f2: { people: 12, hours: 72 } });
  await partner('from');
  expect(report()).toMatchObject({
    total: { people: 0, hours: 0 },
    f2: { people: 0 },
    g: { people: 12, hours: 72 },
    missing: { trainees: 0, trainings: 0 },
  });
});

it('adds certificates and registers without counting anyone twice', async () => {
  const { run, report } = await setup();
  const people = ['sara', 'sam'];
  for (const [id, day] of [
    ['s1', '2026-12-29'],
    ['s2', '2027-01-04'],
  ] as const)
    await run(c.schedule('olga', 'acme', id, session(day, 4, { learners: people })));
  await run(c.mark('olga', 'acme', 's1', { learner: 'sara', status: 'present' }));
  await run(c.mark('olga', 'acme', 's2', { learner: 'sara', status: 'present' }));
  await run(c.mark('olga', 'acme', 's1', { learner: 'sam', status: 'present' }));
  await run(
    c.leave('olga', 'acme', 's1', { learner: 'sam', on: '2026-12-30', reason: 'personal' }),
  );
  const signed: CertificatePayload = {
    title: 'Crisis drill',
    sessions: ['s1', 's2'],
    courses: [],
    from: '2026-12-29',
    to: '2027-01-04',
    minutes: 480,
    modality: 'inPerson',
    employer: 'Globex',
    certification: 'RS5801',
  };
  await run(d.certify('olga', 'acme', 'sara', signed));
  const lines = (year: number) =>
    report(year).trainees.map((t) => [t.learner, t.training, t.minutes, t.left]);
  // Each year keeps its own hours, and whoever left stays on the list, under the same title
  expect(lines(2026)).toEqual([
    ['sara', 'Crisis drill', 240, undefined],
    ['sam', 'Crisis drill', 240, '2026-12-30'],
  ]);
  expect(lines(2027)).toEqual([['sara', 'Crisis drill', 240, undefined]]);
  expect(report(2026).trainings).toMatchObject([{ objective: 'rs', trainees: 2 }]);

  // One certificate a month is still one trainee, and a catch-up joins what was signed
  const monthly = {
    title: 'Work-study',
    courses: ['web'],
    modality: 'distance' as const,
    batch: 'b',
  };
  for (const month of ['03', '04'])
    await run(
      d.certify('olga', 'acme', 'sam', {
        ...monthly,
        from: `2026-${month}-01`,
        to: `2026-${month}-20`,
        minutes: 600,
        nature: 'apprenticeship',
      }),
    );
  expect(report(2026).trainees.find((t) => t.training === 'Work-study')).toMatchObject({
    minutes: 1200,
    from: '2026-03-01',
    to: '2026-04-20',
    status: 'apprentice',
  });
});

it('groups what follows the five main specialities', async () => {
  const { run, report } = await setup();
  const codes = ['326', '344', '310', '333', '315', '412', '413'];
  for (const [i, speciality] of codes.entries()) {
    await run(
      d.certify('olga', 'acme', 'sara', {
        title: `T${i}`,
        sessions: [`x${i}`],
        courses: [],
        from: '2026-03-01',
        to: '2026-03-01',
        minutes: 60 * (10 - i),
        modality: 'inPerson',
      }),
    );
    await run(d.report('olga', 'acme', 2026, { trainings: { [`t${i}`]: { speciality } } }));
  }
  expect(report().f4).toEqual([
    ...codes.slice(0, 5).map((id, i) => ({ id, people: 1, hours: 10 - i })),
    { id: 'others', people: 2, hours: 9 },
  ]);
});

it('takes answers from those who sign only, in known terms', async () => {
  const { run } = await setup();
  await expect(run(d.report('sara', 'acme', 2026, {}))).rejects.toThrow(/Not allowed/);
  expect(reportErrors({})).toEqual([]);
  expect(reportErrors(undefined)).toEqual([]);
  expect(
    reportErrors({
      people: { a: 'x' },
      trainers: ['own'],
      trainings: { a: { speciality: 'toString' } },
      startMonth: 13,
    }),
  ).toEqual(['people', 'trainers', 'trainings', 'startMonth']);
});
