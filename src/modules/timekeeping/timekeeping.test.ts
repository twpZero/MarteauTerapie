import { generateSymmetricKey, open, seal, type EventDraft, type PayloadVault } from '@/core';
import { accessDrafts, accessModule } from '../access';
import { assessmentDrafts as assess, assessmentModule } from '../assessment';
import { catalogDrafts as c, catalogModule } from '../catalog';
import {
  classroomDrafts as cl,
  classroomModule,
  classroomOf,
  type SessionInput,
} from '../classroom';
import {
  competencyDrafts,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfSkills,
} from '../competency';
import { DEFAULT_SETTINGS, gameDrafts, gamificationModule } from '../gamification';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import {
  attendedMinutes,
  batchOf,
  certificateBatches,
  certificateErrors,
  certificateReference,
  certificatesOf,
  inForce,
  requestErrors,
  requestsBy,
  requestsToSign,
  isAssessed,
  resultsErrors,
  revocationErrors,
  trainingResults,
  signedFor,
  learnerTime,
  modalityOf,
  pathTraining,
  providerErrors,
  providerReady,
  timeErrors,
  timekeepingDrafts as d,
  timekeepingModule,
  timekeepingOf,
  timeRecordsOf,
  certificateContent,
  certificateDraft,
  certificateParts,
  coursesContent,
  lastEmployer,
  sessionsAround,
  sessionsContent,
  trainingName,
  trainingPeople,
  trainingPeriod,
  trainingsToCertify,
  trainingTime,
  type TimePayload,
} from '.';

async function vault(): Promise<PayloadVault & { refs: string[] }> {
  const key = await generateSymmetricKey('k');
  const refs: string[] = [];
  return {
    refs,
    seal: async (event, ref) => {
      refs.push(ref);
      return seal(event.payload, key);
    },
    open: async (_tenant, sealed) => open(sealed, key),
  };
}

const at = (day: string, time: string) => `2026-01-${day}T${time}:00.000Z`;

const lesson = (day: string, from: string, to: string, active: number): TimePayload => ({
  activity: 'lesson',
  course: 'web-101',
  lesson: 'l1',
  start: at(day, from),
  end: at(day, to),
  active,
});

const lecture = (id: string, meeting: SessionInput['meeting']): SessionInput => ({
  title: `Lecture ${id}`,
  course: 'web-101',
  groups: ['blue'],
  start: at('06', '09:00'),
  end: at('06', '11:00'),
  meeting,
});

/**
 * Tom teaches "web-101" to the blue group (Sara, Sam). Lesson 1 takes 30 minutes; lesson 2
 * has no standard duration. The clock of the harness is moved to 2026-01-08.
 */
async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    classroomModule,
    gamificationModule,
    timekeepingModule,
  ]);
  const v = await vault();
  h.runtime.useVault(v);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sam'));
  await run(c.createCourse('tom', 'acme', 'web-101', { title: 'Web basics' }));
  await run(c.createLesson('tom', 'acme', 'web-101', 'l1', 'HTTP'));
  await run(c.updateLesson('tom', 'acme', 'l1', { title: 'HTTP', blocks: [], minutes: 30 }));
  await run(c.createLesson('tom', 'acme', 'web-101', 'l2', 'Recon'));
  await run(c.publishCourse('tom', 'acme', 'web-101'));
  await run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id: 'web-101' },
      { to: { kind: 'group', id: 'blue' }, permission: 'view' },
    ),
  );
  h.advance(Date.parse('2026-01-08T00:00:00.000Z') - Date.parse('2026-01-01T00:00:00.000Z'));
  const s = () => h.runtime.state;
  return { ...h, run, s, vault: v };
}

describe('timekeeping: records', () => {
  it('keeps the time a learner measured, sealed for their key', async () => {
    const h = await setup();
    await h.run(d.record('sara', 'acme', lesson('05', '09:00', '09:30', 1500)));
    expect(h.vault.refs).toEqual(['member:sara']);
    expect(timeRecordsOf(h.s(), 'acme', 'sara')).toMatchObject([{ active: 1500, lesson: 'l1' }]);
  });

  it('lets nobody record time for someone else, nor an outsider record any', async () => {
    const h = await setup();
    const forged = { ...d.record('sam', 'acme', lesson('05', '09:00', '09:30', 60)) };
    forged.object = { kind: 'learner', id: 'sara' };
    await expect(h.run(forged)).rejects.toThrow();
    await expect(
      h.run(d.record('eve', 'acme', lesson('05', '09:00', '09:30', 60))),
    ).rejects.toThrow();
  });

  it('ignores records from a clock running ahead', async () => {
    const h = await setup();
    await h.run(d.record('sara', 'acme', lesson('09', '09:00', '09:30', 600)));
    expect(timeRecordsOf(h.s(), 'acme', 'sara')).toEqual([]);
  });

  it('refuses malformed records', () => {
    const ok = lesson('05', '09:00', '09:30', 1500);
    expect(timeErrors(ok)).toEqual([]);
    expect(timeErrors({ ...ok, active: 1900 })).toContain('active is longer than the span');
    expect(timeErrors({ ...ok, active: 0 })).toContain('active');
    expect(timeErrors({ ...ok, start: 'yesterday' })).toContain('start');
    expect(timeErrors({ ...ok, activity: 'nap' })).toContain('activity');
    expect(timeErrors({ ...ok, lesson: undefined })).toContain('lesson');
    expect(timeErrors({ ...ok, activity: 'lab' })).toContain('a lab needs its exercise');
    expect(timeErrors({ ...ok, course: 'a b' })).toContain('course');
    expect(timeErrors({ ...ok, end: at('07', '09:30'), active: 600 })).toContain('span');
    expect(timeErrors(null)).toContain('activity');
  });
});

describe('timekeeping: hours', () => {
  it('counts standard time for completed lessons, measured time otherwise, and live hours', async () => {
    const h = await setup();
    await h.run(d.record('sara', 'acme', lesson('05', '09:00', '09:25', 1200)));
    await h.run(
      d.record('sara', 'acme', {
        ...lesson('05', '10:00', '10:15', 420),
        lesson: 'l2',
      }),
    );
    await h.run(
      d.record('sara', 'acme', {
        ...lesson('05', '10:15', '10:20', 300),
        activity: 'lab',
        lesson: 'l2',
        exercise: 'x-lab',
      }),
    );
    await h.run(d.record('sara', 'acme', { ...lesson('07', '18:00', '18:10', 600), lesson: 'l2' }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l2'));
    // Two hours in a room: arrived 15 minutes late and left 15 minutes early.
    await h.run(cl.schedule('tom', 'acme', 'room', lecture('room', { kind: 'none' })));
    await h.run(
      cl.mark('tom', 'acme', 'room', {
        learner: 'sara',
        status: 'late',
        minutesLate: 15,
        minutesLeftEarly: 15,
      }),
    );
    // An online lecture she missed, and a cancelled one.
    await h.run(cl.schedule('tom', 'acme', 'web', lecture('web', { kind: 'room', room: 'r1' })));
    await h.run(cl.mark('tom', 'acme', 'web', { learner: 'sara', status: 'absent' }));
    await h.run(cl.schedule('tom', 'acme', 'off', lecture('off', { kind: 'none' })));
    await h.run(cl.mark('tom', 'acme', 'off', { learner: 'sara', status: 'present' }));
    await h.run(cl.cancel('tom', 'acme', 'off', 'Snow'));

    const time = learnerTime(h.s(), 'acme', 'sara');
    expect(time.active).toEqual({ lesson: 2220, lab: 300 });
    expect(time.live).toBe(90);
    expect(time.days).toEqual(['2026-01-05', '2026-01-06', '2026-01-07', '2026-01-08']);
    const [course] = time.courses;
    expect(course).toMatchObject({
      course: 'web-101',
      title: 'Web basics',
      active: 2520,
      lab: 300,
      standard: 30,
      measured: 22,
      live: 90,
      realised: 142,
      untimed: 1,
      first: '2026-01-05',
      last: '2026-01-08',
    });
    expect(course!.lessons.map((l) => [l.lesson, l.standard, l.credited])).toEqual([
      ['l1', 30, 30],
      ['l2', undefined, 22],
    ]);
    expect(course!.sessions.map((a) => [a.session.id, a.minutes])).toEqual([
      ['room', 90],
      ['web', 0],
    ]);
    expect(time.realised).toBe(142);
    expect(modalityOf(course!)).toBe('mixed');

    // Over a period that holds only the lecture
    const sixth = learnerTime(h.s(), 'acme', 'sara', { from: '2026-01-06', to: '2026-01-06' });
    expect(sixth.active).toEqual({ lesson: 0, lab: 0 });
    expect(sixth.courses[0]).toMatchObject({ standard: 0, live: 90, realised: 90 });
    expect(modalityOf(sixth.courses[0]!)).toBe('inPerson');

    // Nothing for Sam
    expect(learnerTime(h.s(), 'acme', 'sam')).toMatchObject({ realised: 0, courses: [] });
  });

  it('adds up a training path, and a group’s sessions over a few days', async () => {
    const h = await setup();
    await h.run(c.createCourse('tom', 'acme', 'net-201', { title: 'Networks' }));
    await h.run(c.createLesson('tom', 'acme', 'net-201', 'n1', 'Routing'));
    await h.run(c.updateLesson('tom', 'acme', 'n1', { title: 'Routing', blocks: [], minutes: 60 }));
    await h.run(c.publishCourse('tom', 'acme', 'net-201'));
    await h.run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'course', id: 'net-201' },
        { to: { kind: 'group', id: 'blue' }, permission: 'view' },
      ),
    );
    await h.run(
      c.createPath('tom', 'acme', 'soc', {
        title: 'SOC analyst',
        courses: ['web-101', 'net-201'],
      }),
    );
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    await h.run(c.completeLesson('sara', 'acme', 'net-201', 'n1'));
    // Blue's day in the room on web-101, and the red group's online lecture of the same
    // course, which Sara joined too
    await h.run(cl.schedule('tom', 'acme', 'room', lecture('room', { kind: 'none' })));
    await h.run(cl.mark('tom', 'acme', 'room', { learner: 'sara', status: 'present' }));
    await h.run(groupDrafts.create('tom', 'acme', 'red', 'Red team'));
    await h.run(groupDrafts.addMember('tom', 'acme', 'red', 'sara'));
    await h.run(
      cl.schedule('tom', 'acme', 'red-web', {
        ...lecture('red', { kind: 'room', room: 'r1' }),
        groups: ['red'],
        start: at('07', '09:00'),
        end: at('07', '10:00'),
      }),
    );
    await h.run(cl.mark('tom', 'acme', 'red-web', { learner: 'sara', status: 'present' }));

    const now = Date.parse(at('08', '12:00'));
    const soc = pathTraining(h.s(), 'acme', 'soc', now);
    expect(soc).toEqual({
      sessions: ['room', 'red-web'],
      courses: ['web-101', 'net-201'],
      open: true,
    });
    const path = trainingTime(h.s(), 'acme', 'sara', soc);
    // A session of a course counts once, as a session
    expect(path).toMatchObject({
      realised: 30 + 120 + 60 + 60,
      first: '2026-01-06',
      last: '2026-01-08',
      modality: 'mixed',
    });
    expect(path.courses.map((x) => [x.course, x.minutes])).toEqual([
      ['web-101', 30],
      ['net-201', 60],
    ]);

    // Blue's training: its own session, and the self-paced work in its course
    const blue = sessionsContent(h.s(), 'acme', ['room']);
    expect(blue).toEqual({ sessions: ['room'], courses: ['web-101'] });
    expect(trainingTime(h.s(), 'acme', 'sara', blue)).toMatchObject({
      realised: 30 + 120,
      modality: 'mixed',
    });
    // Only the days of the sessions: the room alone
    expect(
      trainingTime(h.s(), 'acme', 'sara', blue, { from: '2026-01-06', to: '2026-01-06' }),
    ).toMatchObject({ realised: 120, modality: 'inPerson' });
    expect(trainingTime(h.s(), 'acme', 'sam', blue)).toMatchObject({ realised: 0, sessions: [] });
    expect(pathTraining(h.s(), 'acme', 'ghost', now)).toEqual({ sessions: [], courses: [] });
  });

  it('uses the organisation time zone for days', async () => {
    const h = await setup();
    await h.run(
      gameDrafts.saveSettings('olga', 'acme', {
        ...DEFAULT_SETTINGS,
        timezone: 'Pacific/Auckland',
      }),
    );
    await h.run(d.record('sara', 'acme', lesson('05', '22:00', '22:30', 1200)));
    expect(learnerTime(h.s(), 'acme', 'sara').days).toEqual(['2026-01-06']);
  });

  it('counts the minutes a learner attended a session', () => {
    const session = {
      ...lecture('x', { kind: 'none' }),
      id: 'x',
      tenant: 'acme',
      teachers: [],
      createdBy: 'tom',
      cancelled: false,
    };
    const rec = (status: 'present' | 'excused', more = {}) => ({
      status,
      by: 'tom',
      at: '',
      ...more,
    });
    expect(attendedMinutes(session, rec('present'))).toBe(120);
    expect(attendedMinutes(session, rec('present', { minutesLeftEarly: 200 }))).toBe(0);
    expect(attendedMinutes(session, rec('excused'))).toBe(0);
    expect(attendedMinutes(session)).toBe(0);
  });

  it('reads the standard duration of a lesson, and refuses odd ones', async () => {
    const h = await setup();
    await expect(
      h.run(c.updateLesson('tom', 'acme', 'l2', { title: 'Recon', blocks: [], minutes: 0 })),
    ).rejects.toThrow('minutes');
    await h.run(c.updateLesson('tom', 'acme', 'l1', { title: 'HTTP', blocks: [] }));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    expect(learnerTime(h.s(), 'acme', 'sara').courses[0]).toMatchObject({
      standard: 0,
      untimed: 1,
    });
  });
});

describe('timekeeping: certificates', () => {
  it('lets owners and admins set the provider and sign certificates', async () => {
    const h = await setup();
    expect(providerReady(h.s(), 'acme')).toBe(false);
    await expect(
      h.run(d.provider('tom', 'acme', { name: 'ACME Academy', signatory: 'Tom' })),
    ).rejects.toThrow();
    await h.run(
      d.provider('olga', 'acme', {
        name: ' ACME Academy ',
        declaration: '11 75 12345 75',
        signatory: 'Olga Owner',
        city: '',
      }),
    );
    expect(timekeepingOf(h.s(), 'acme').provider).toEqual({
      name: 'ACME Academy',
      declaration: '11 75 12345 75',
      signatory: 'Olga Owner',
    });
    expect(providerReady(h.s(), 'acme')).toBe(true);

    const certificate = {
      course: 'web-101',
      from: '2026-01-05',
      to: '2026-01-08',
      minutes: 132,
      modality: 'mixed' as const,
    };
    h.vault.refs.length = 0;
    await h.run(d.certify('adam', 'acme', 'sara', certificate));
    expect(h.vault.refs).toEqual(['member:sara']);
    await expect(h.run(d.certify('tom', 'acme', 'sara', certificate))).rejects.toThrow();
    await expect(h.run(d.certify('olga', 'acme', 'eve', certificate))).rejects.toThrow();
    expect(certificatesOf(h.s(), 'acme', 'sara')).toMatchObject([
      { ...certificate, learner: 'sara', by: 'adam' },
    ]);
  });

  it('withdraws, corrects and groups certificates', async () => {
    const h = await setup();
    const base = {
      course: 'web-101',
      title: 'Web basics',
      from: '2026-01-05',
      to: '2026-01-08',
      minutes: 120,
      modality: 'distance' as const,
    };
    await h.run(d.certify('adam', 'acme', 'sara', { ...base, batch: 'b1' }));
    await h.run(d.certify('adam', 'acme', 'sam', { ...base, batch: 'b1' }));
    const of = (u: string) => certificatesOf(h.s(), 'acme', u);
    const [first] = of('sara');

    // Only owners and admins, and only that person's certificate
    const revocation = { certificate: first!.id, reason: ' Wrong dates ' };
    await expect(h.run(d.revoke('tom', 'acme', 'sara', revocation))).rejects.toThrow();
    await h.run(d.revoke('adam', 'acme', 'sam', revocation));
    expect(of('sara')[0]!.revoked).toBeUndefined();
    h.vault.refs.length = 0;
    await h.run(d.revoke('adam', 'acme', 'sara', revocation));
    expect(h.vault.refs).toEqual(['member:sara']);
    expect(of('sara')[0]!.revoked).toMatchObject({ by: 'adam', reason: 'Wrong dates' });

    // A correction takes the old one's place, for the same person only
    const sams = of('sam')[0]!;
    await h.run(d.certify('adam', 'acme', 'sara', { ...base, replaces: sams.id }));
    expect(of('sam')[0]!.replacedBy).toBeUndefined();
    await h.run(d.certify('adam', 'acme', 'sam', { ...base, minutes: 90, replaces: sams.id }));
    const after = of('sam');
    expect(after.filter(inForce)).toMatchObject([{ minutes: 90 }]);
    expect(after.find((c) => c.id === sams.id)!.replacedBy).toBe(after.find(inForce)!.id);

    // Signed together, they stay together; the rest goes by training and day
    const batches = certificateBatches(h.s(), 'acme');
    expect(batches.map((b) => b.certificates.length).sort()).toEqual([2, 2]);
    expect(batches[0]).toMatchObject({ title: 'Web basics', from: '2026-01-05', to: '2026-01-08' });
    expect(
      batchOf(h.s(), 'acme', sams.id)
        .map((c) => c.learner)
        .sort(),
    ).toEqual(['sam', 'sara']);
    expect(batchOf(h.s(), 'acme', 'nope')).toEqual([]);
    expect(
      certificateBatches(h.s(), 'acme', ['sam']).flatMap((b) =>
        b.certificates.map((c) => c.learner),
      ),
    ).toEqual(['sam', 'sam']);
  });

  it('gives certificates a short reference', () => {
    expect(certificateReference('01JFABCDEFGHJKMNPQ7K3F9Q2C')).toBe('MT-7K3F-9Q2C');
    expect(certificateReference('e12')).toBe('MT-0000-0E12');
  });

  it('refuses malformed certificates and provider details', () => {
    const ok = {
      course: 'c',
      from: '2026-01-01',
      to: '2026-01-31',
      minutes: 60,
      modality: 'distance',
    };
    expect(certificateErrors(ok)).toEqual([]);
    expect(certificateErrors({ ...ok, from: '2026-02-01' })).toContain(
      'the period ends before it starts',
    );
    expect(certificateErrors({ ...ok, minutes: -1, modality: 'by post', to: 'soon' })).toEqual([
      'to',
      'minutes',
      'modality',
    ]);
    expect(certificateErrors({ ...ok, course: '', employer: 1 })).toEqual(['course', 'employer']);
    expect(certificateErrors(undefined)).toContain('sessions or courses');
    // A training path, or a group's sessions with the title it is printed with
    expect(certificateErrors({ ...ok, course: undefined, path: 'soc' })).toEqual([]);
    const group = { ...ok, course: undefined, group: 'blue', sessions: ['s1', 's2'] };
    expect(certificateErrors({ ...group, title: 'SOC week' })).toEqual([]);
    expect(certificateErrors({ ...group, title: ' ' })).toEqual(['title']);
    expect(certificateErrors({ ...ok, path: 'soc' })).toEqual(['sessions or courses']);
    // Any sessions and courses, with a title
    const made = { ...ok, course: undefined, sessions: ['s1'], courses: ['web', 'net'] };
    expect(certificateErrors({ ...made, title: 'SOC week' })).toEqual([]);
    expect(certificateErrors(made)).toEqual(['title']);
    expect(certificateErrors({ ...made, title: 'A', sessions: [], courses: [] })).toEqual([
      'sessions or courses',
    ]);
    expect(certificateErrors({ ...group, title: 'x'.repeat(201), sessions: 's1' })).toEqual([
      'sessions',
      'title',
    ]);
    expect(providerErrors({ name: 'x'.repeat(201), colour: 'red' })).toEqual([
      'unknown field colour',
      'name',
    ]);
    expect(providerErrors('ACME')).toEqual(['provider']);
    expect(
      certificateErrors({
        ...ok,
        nature: 'party',
        provider: { colour: 1 },
        batch: '',
        replaces: 3,
      }),
    ).toEqual(['nature', 'provider', 'batch', 'replaces']);
    expect(certificateErrors({ ...ok, nature: 'validation', provider: { name: 'A' } })).toEqual([]);
    expect(revocationErrors({ certificate: 'e1', reason: 'Mistake' })).toEqual([]);
    expect(revocationErrors({ reason: '  ' })).toEqual(['certificate', 'reason']);
    expect(revocationErrors(undefined)).toEqual(['certificate', 'reason']);
  });
});

describe('timekeeping: trainings', () => {
  const day = (id: string, date: string, more: Partial<SessionInput> = {}): SessionInput => ({
    title: `Day ${id}`,
    groups: ['blue'],
    start: `${date}T09:00:00.000Z`,
    end: `${date}T12:00:00.000Z`,
    meeting: { kind: 'none' },
    ...more,
  });
  const NOW = Date.parse('2026-03-20T00:00:00.000Z');
  const everyone = { sees: () => true, runs: () => true };

  /** Three days in January, a fourth in March, all attended by Sara; Sam came once. */
  async function bootcamp() {
    const h = await setup();
    for (const [id, date] of [
      ['d1', '2026-01-12'],
      ['d2', '2026-01-13'],
      ['d3', '2026-02-02'],
      ['d4', '2026-03-16'],
    ] as const)
      await h.run(cl.schedule('tom', 'acme', id, day(id, date)));
    h.advance(NOW - Date.parse('2026-01-08T00:00:00.000Z'));
    for (const id of ['d1', 'd2', 'd3', 'd4'])
      await h.run(cl.mark('tom', 'acme', id, { learner: 'sara', status: 'present' }));
    await h.run(cl.mark('tom', 'acme', 'd2', { learner: 'sam', status: 'present' }));
    await h.run(cl.mark('tom', 'acme', 'd3', { learner: 'sam', status: 'absent' }));
    const session = (id: string) => classroomOf(h.s(), 'acme').sessions[id]!;
    return { ...h, session };
  }

  it('puts together the sessions of the same people less than 30 days apart', async () => {
    const h = await bootcamp();
    const around = (id: string) =>
      sessionsAround(h.s(), 'acme', h.session(id), NOW).map((s) => s.id);
    expect(around('d3')).toEqual(['d1', 'd2', 'd3']);
    expect(around('d4')).toEqual(['d4']);
    expect(trainingName(h.s(), 'acme', [h.session('d4')])).toBe('Day d4');
    expect(trainingName(h.s(), 'acme', [h.session('d1'), h.session('d2')])).toBe('Blue team');
    const content = sessionsContent(h.s(), 'acme', around('d1'));
    expect(trainingPeriod(h.s(), 'acme', content)).toEqual({
      from: '2025-12-13',
      to: '2026-03-04',
    });
    expect(trainingPeople(h.s(), 'acme', content)).toEqual(['sam', 'sara']);
  });

  it('offers what is finished and not certified yet, then no more', async () => {
    const h = await bootcamp();
    const ready = () =>
      trainingsToCertify(h.s(), 'acme', NOW, everyone).map((x) => [x.kind, x.id, x.learners]);
    expect(ready()).toEqual([
      ['sessions', 'd4', ['sara']],
      ['sessions', 'd1', ['sam', 'sara']],
    ]);
    const content = sessionsContent(h.s(), 'acme', ['d4']);
    const [part] = certificateParts(h.s(), 'acme', 'sara', content);
    await h.run(
      d.certify('olga', 'acme', 'sara', {
        ...certificateDraft('March day', part!)!,
        employer: 'Globex',
      }),
    );
    expect(ready()).toEqual([['sessions', 'd1', ['sam', 'sara']]]);
    expect(certificateParts(h.s(), 'acme', 'sara', content)[0]!.signed).toMatchObject({
      title: 'March day',
      sessions: ['d4'],
      courses: [],
    });
    expect(lastEmployer(h.s(), 'acme', 'sara')).toBe('Globex');
    expect(lastEmployer(h.s(), 'acme', 'sam')).toBeUndefined();
    // Correcting it, or nobody running the session, changes what is offered
    const [again] = certificateParts(h.s(), 'acme', 'sara', content, {
      correcting: certificatesOf(h.s(), 'acme', 'sara')[0]!.id,
    });
    expect(again!.signed).toBeUndefined();
    expect(trainingsToCertify(h.s(), 'acme', NOW, { sees: () => true, runs: () => false })).toEqual(
      [],
    );
  });

  it('waits for the sessions still to come', async () => {
    const h = await bootcamp();
    await h.run(cl.schedule('tom', 'acme', 'd5', day('d5', '2026-03-30')));
    expect(trainingsToCertify(h.s(), 'acme', NOW, everyone).map((x) => x.id)).toEqual(['d1']);
  });

  it('draws up one certificate per month when asked', async () => {
    const h = await bootcamp();
    const content = sessionsContent(h.s(), 'acme', ['d1', 'd2', 'd3', 'd4']);
    const parts = certificateParts(h.s(), 'acme', 'sara', content, { monthly: true });
    expect(parts.map((p) => [p.time.first, p.time.last, p.time.realised])).toEqual([
      ['2026-01-12', '2026-01-13', 360],
      ['2026-02-02', '2026-02-02', 180],
      ['2026-03-16', '2026-03-16', 180],
    ]);
    expect(certificateParts(h.s(), 'acme', 'olga', content, { monthly: true })).toHaveLength(1);
    expect(
      certificateDraft('None', certificateParts(h.s(), 'acme', 'olga', content)[0]!),
    ).toBeUndefined();
  });

  it('certifies a course on its own, and never the same lessons twice', async () => {
    const h = await setup();
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l1'));
    await h.run(c.completeLesson('sara', 'acme', 'web-101', 'l2'));
    const now = Date.parse('2026-01-09T00:00:00.000Z');
    const ready = () => trainingsToCertify(h.s(), 'acme', now, everyone).map((x) => [x.kind, x.id]);
    expect(ready()).toEqual([['course', 'web-101']]);
    const web = coursesContent(h.s(), 'acme', ['web-101'], now);
    expect(trainingPeople(h.s(), 'acme', web)).toEqual(['sara']);
    expect(trainingPeriod(h.s(), 'acme', web)).toEqual({});
    // Signed the old way, naming the course: still known
    await h.run(
      d.certify('olga', 'acme', 'sara', {
        course: 'web-101',
        from: '2026-01-05',
        to: '2026-01-08',
        minutes: 30,
        modality: 'distance',
      }),
    );
    expect(ready()).toEqual([]);
    expect(certificateParts(h.s(), 'acme', 'sara', web)[0]!.signed).toBeDefined();
    const [old] = certificatesOf(h.s(), 'acme', 'sara');
    expect(certificateContent(h.s(), 'acme', old!)).toMatchObject({ courses: ['web-101'] });

    // A later session of the same course only adds its own hours
    h.advance(3 * 86_400_000);
    await h.run(
      cl.schedule('tom', 'acme', 'later', day('later', '2026-01-10', { course: 'web-101' })),
    );
    await h.run(cl.mark('tom', 'acme', 'later', { learner: 'sara', status: 'present' }));
    const [part] = certificateParts(
      h.s(),
      'acme',
      'sara',
      sessionsContent(h.s(), 'acme', ['later']),
    );
    expect(part!.signed).toBeUndefined();
    expect(part!.time.realised).toBe(180);
  });

  it('certifies a finished path rather than each of its courses', async () => {
    const h = await setup();
    await h.run(c.createPath('tom', 'acme', 'soc', { title: 'SOC', courses: ['web-101'] }));
    await h.run(cl.schedule('tom', 'acme', 's1', day('s1', '2026-01-06', { course: 'web-101' })));
    const session = classroomOf(h.s(), 'acme').sessions.s1!;
    expect(trainingName(h.s(), 'acme', [session, { ...session, id: 's2' }])).toBe('Web basics');
    for (const l of ['l1', 'l2']) await h.run(c.completeLesson('sara', 'acme', 'web-101', l));
    const now = Date.parse('2026-01-09T00:00:00.000Z');
    const ready = (sees = true) =>
      trainingsToCertify(h.s(), 'acme', now, { sees: () => sees, runs: () => false });
    expect(ready().map((x) => [x.kind, x.title])).toEqual([['path', 'SOC']]);
    expect(ready(false)).toEqual([]);
    // A certificate for a group's sessions, signed before certificates listed their content
    await h.run(cl.mark('tom', 'acme', 's1', { learner: 'sara', status: 'present' }));
    const old = {
      title: 'Blue week',
      group: 'blue',
      from: '2026-01-05',
      to: '2026-01-08',
      minutes: 210,
      modality: 'mixed' as const,
    };
    await h.run(d.certify('olga', 'acme', 'sara', old));
    const [first] = certificatesOf(h.s(), 'acme', 'sara');
    expect(certificateContent(h.s(), 'acme', first!)).toMatchObject({ sessions: ['s1'] });
    expect(certificateContent(h.s(), 'acme', { ...first!, sessions: ['s1'] })).toEqual({
      sessions: ['s1'],
      courses: ['web-101'],
    });
    expect(ready()).toEqual([]);
  });

  it('follows people invited by name, without any group', async () => {
    const h = await setup();
    const alone = day('one', '2026-01-07', { groups: [], learners: ['sara', 'sara'] });
    await h.run(cl.schedule('tom', 'acme', 'one', alone));
    await h.run(cl.mark('tom', 'acme', 'one', { learner: 'sara', status: 'present' }));
    const content = sessionsContent(h.s(), 'acme', ['one']);
    expect(trainingPeople(h.s(), 'acme', content)).toEqual(['sara']);
    expect(trainingTime(h.s(), 'acme', 'sara', content).realised).toBe(180);
    await expect(
      h.run(cl.schedule('tom', 'acme', 'two', { ...alone, learners: ['stranger'] })),
    ).rejects.toThrow();
  });
});

describe('timekeeping: requests', () => {
  /** Two hours attended by Sara, and one by Sam. */
  async function held() {
    const h = await setup();
    await h.run(cl.schedule('tom', 'acme', 'room', lecture('room', { kind: 'none' })));
    await h.run(cl.mark('tom', 'acme', 'room', { learner: 'sara', status: 'present' }));
    await h.run(
      cl.mark('tom', 'acme', 'room', { learner: 'sam', status: 'present', minutesLeftEarly: 60 }),
    );
    const now = Date.parse('2026-01-09T00:00:00.000Z');
    const ready = () =>
      trainingsToCertify(h.s(), 'acme', now, { sees: () => true, runs: () => true });
    const waiting = () =>
      requestsToSign(h.s(), 'acme').map((x) => [x.request.title, x.left] as const);
    const sign = (learner: string, batch: string) => {
      const content = sessionsContent(h.s(), 'acme', ['room']);
      const [part] = certificateParts(h.s(), 'acme', learner, content);
      return h.run(
        d.certify('olga', 'acme', learner, { ...certificateDraft('Web week', part!)!, batch }),
      );
    };
    return { ...h, ready, waiting, sign };
  }
  const asked = {
    title: ' Web week ',
    sessions: ['room'],
    courses: ['web-101'],
    people: [{ learner: 'sara', employer: 'Globex' }, { learner: 'sam' }],
  };

  it('waits for a signature until everyone has their certificate', async () => {
    const h = await held();
    expect(h.ready()).toHaveLength(1);
    await h.run(d.request('tom', 'acme', 'r1', asked));
    expect(h.vault.refs.at(-1)).toBe('staff');
    // Asked for once is enough
    expect(h.ready()).toEqual([]);
    expect(h.waiting()).toEqual([['Web week', ['sara', 'sam']]]);
    // Signing stopped after the first one: the rest still waits
    await h.sign('sara', 'r1');
    expect(h.waiting()).toEqual([['Web week', ['sam']]]);
    expect([...signedFor(h.s(), 'acme', 'r1')]).toEqual(['sara']);
    await h.sign('sam', 'r1');
    expect(h.waiting()).toEqual([]);
    expect(requestsBy(h.s(), 'acme', 'tom')).toEqual([]);
  });

  it('goes back with a note, and comes again or is withdrawn', async () => {
    const h = await held();
    await h.run(d.request('tom', 'acme', 'r1', { ...asked, monthly: true, from: '2026-01-01' }));
    await h.run(d.sendBack('olga', 'acme', 'r1', ' Wrong employer '));
    expect(h.waiting()).toEqual([]);
    expect(requestsBy(h.s(), 'acme', 'tom')[0]!.request.returned).toMatchObject({
      by: 'olga',
      note: 'Wrong employer',
    });
    await h.run(d.request('tom', 'acme', 'r1', asked));
    expect(h.waiting()).toHaveLength(1);
    // Nobody else changes or withdraws it
    await h.run(d.request('tina', 'acme', 'r1', { ...asked, title: 'Mine' }));
    await h.run(d.withdraw('tina', 'acme', 'r1'));
    expect(h.waiting()).toEqual([['Web week', ['sara', 'sam']]]);
    await h.run(d.withdraw('tom', 'acme', 'r1'));
    expect(h.waiting()).toEqual([]);
    await h.run(d.sendBack('olga', 'acme', 'r1', 'Too late'));
    expect(timekeepingOf(h.s(), 'acme').requests).toEqual({});
  });

  it('leaves preparing to trainers and signing to owners and admins', async () => {
    const h = await held();
    await expect(h.run(d.request('sara', 'acme', 'r1', asked))).rejects.toThrow();
    await h.run(d.request('tom', 'acme', 'r1', asked));
    await expect(h.run(d.sendBack('tom', 'acme', 'r1', 'No'))).rejects.toThrow();
    await expect(h.sign('ghost', 'r1')).rejects.toThrow();
  });

  it('refuses malformed requests', () => {
    expect(requestErrors(asked)).toEqual([]);
    expect(requestErrors(undefined)).toEqual(['title', 'sessions', 'courses', 'people']);
    expect(
      requestErrors({
        ...asked,
        open: 1,
        monthly: 'yes',
        from: 'soon',
        nature: 'party',
        people: [{ learner: '' }],
      }),
    ).toEqual(['open', 'monthly', 'from', 'nature', 'people']);
  });
});

describe('timekeeping: results', () => {
  it('gathers objectives, ratings, rubrics and exercises', async () => {
    const h = await acme([
      groupsModule,
      accessModule,
      catalogModule,
      competencyModule,
      classroomModule,
      assessmentModule,
      timekeepingModule,
    ]);
    h.runtime.useVault(await vault());
    const run = (draft: EventDraft) => h.runtime.dispatch(draft);
    const s = () => h.runtime.state;
    const pressure = ecsfItemId('soft', 'Work under pressure');
    const logs = ecsfItemId('know-how', 'Manage and analyse log files');
    const threats = ecsfItemId('knowledge', 'Cyber threats');
    await run(competencyDrafts.importFramework('olga', 'acme', ecsfFramework));
    await run(competencyDrafts.importFramework('olga', 'acme', ecsfSkills));
    await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
    await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
    await run(c.createCourse('tom', 'acme', 'web-101', { title: 'Web basics' }));
    await run(c.createLesson('tom', 'acme', 'web-101', 'l1', 'HTTP'));
    const spec = {
      questions: [
        {
          id: 'q1',
          prompt: 'Port?',
          choices: [
            { id: 'a', text: '80' },
            { id: 'b', text: '1' },
          ],
          correct: ['a'],
        },
      ],
      passScore: 1,
    };
    for (const x of ['x1', 'x2'])
      await run(c.createExercise('tom', 'acme', 'l1', x, { title: x, kind: 'quiz', spec }));
    await run(c.publishCourse('tom', 'acme', 'web-101'));
    await run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'course', id: 'web-101' },
        { to: { kind: 'group', id: 'blue' }, permission: 'view' },
      ),
    );
    await run(
      competencyDrafts.align('olga', 'acme', { kind: 'course', id: 'web-101' }, threats, {
        level: 1,
        points: 10,
      }),
    );
    await run(
      cl.saveRubric('tom', 'acme', 'oral', {
        title: 'Oral debrief',
        criteria: [
          {
            id: 'clear',
            title: 'Clear',
            weight: 1,
            levels: [
              { id: 'no', label: 'No', points: 0 },
              { id: 'half', label: 'Partly', points: 1 },
              { id: 'yes', label: 'Yes', points: 2 },
            ],
          },
        ],
      }),
    );
    const from = Date.parse('2026-01-01T00:00:00.000Z');
    for (const [i, id] of ['s1', 's2'].entries())
      await run(
        cl.schedule('tom', 'acme', id, {
          title: id,
          groups: ['blue'],
          start: new Date(from + i * 3_600_000).toISOString(),
          end: new Date(from + (i + 1) * 3_600_000).toISOString(),
          meeting: { kind: 'none' },
          focus: [pressure, logs],
          rubric: 'oral',
        }),
      );
    h.advance(86_400_000);
    const content = { sessions: ['s1', 's2'], courses: ['web-101', 'gone'] };
    const results = () => trainingResults(s(), 'acme', 'sara', content, (id) => `#${id}`);
    expect(
      isAssessed(trainingResults(s(), 'acme', 'sara', { ...content, courses: [] }, String)),
    ).toBe(false);
    await run(assess.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 2 } }));
    h.advance(1000);
    // The latest session counts, and one withdrawn doesn't
    await run(
      assess.rate('tom', 'acme', 's2', { learner: 'sara', ratings: { [pressure]: 4, [logs]: 1 } }),
    );
    h.advance(1000);
    await run(assess.rate('tom', 'acme', 's2', { learner: 'sara', ratings: { [logs]: 0 } }));
    await run(
      cl.evaluate('tom', 'acme', 'e1', {
        learner: 'sara',
        rubric: 'oral',
        session: 's2',
        scores: { clear: 'half' },
      }),
    );
    await run(c.attempt('sara', 'acme', 'x1', { answers: { q1: ['a'] } }));
    expect(results()).toEqual({
      skills: [
        { id: pressure, title: `#${pressure}`, rating: 4 },
        { id: logs, title: `#${logs}` },
        { id: threats, title: `#${threats}` },
      ],
      checks: [
        { title: 'Oral debrief', score: 0.5 },
        { title: 'Web basics', passed: 1, of: 2 },
      ],
    });
    expect(isAssessed(results())).toBe(true);
    expect(resultsErrors(results())).toEqual([]);
  });

  it('refuses malformed results', () => {
    expect(resultsErrors(undefined)).toEqual(['skills', 'checks']);
    expect(
      resultsErrors({
        skills: [{ id: 'a', title: 'A', rating: 5 }],
        checks: [{ title: 'B', passed: 3, of: 2 }],
      }),
    ).toEqual(['skills', 'checks']);
    expect(resultsErrors({ skills: [{ id: 'a', title: ' ' }], checks: [] })).toEqual(['skills']);
  });
});
