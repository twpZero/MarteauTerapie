import { screen, waitFor, within } from '@testing-library/react';
import { accessDrafts } from '@/modules/access';
import { catalogDrafts as c, pathOf, stepsOf } from '@/modules/catalog';
import { tenantRecognition } from '@/modules/recognition';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, startApp, switchTo } from './testing/journey';

describe('training paths', () => {
  it('is built in sections, followed in order, and resumed from the home page', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenancyOf(runtime.state).tenants[tenant]!.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => m.userId !== tom)!.userId;
    const everyone = { to: { kind: 'tenant' as const }, permission: 'view' as const };
    for (const [id, title] of [
      ['web', 'Web basics'],
      ['net', 'Networks'],
    ] as const) {
      await runtime.dispatch(
        c.createCourse(tom, tenant, id, { title, classification: 'internal' }),
      );
      await runtime.dispatch(c.createLesson(tom, tenant, id, `${id}-1`, 'First'));
      await runtime.dispatch(
        c.updateLesson(tom, tenant, `${id}-1`, { title: 'First', blocks: [], minutes: 40 }),
      );
      await runtime.dispatch(c.publishCourse(tom, tenant, id));
      await runtime.dispatch(accessDrafts.grant(tom, tenant, { kind: 'course', id }, everyone));
    }
    await runtime.dispatch(
      c.createPath(tom, tenant, 'track', {
        title: 'Blue track',
        classification: 'internal',
        courses: ['web'],
      }),
    );

    // Tom adds a step, a section with a live session, follows them in order and adds a badge
    window.location.hash = '#/paths/track';
    const form = await screen.findByRole('form', { name: 'Edit' });
    await user.selectOptions(within(form).getByLabelText('Order'), 'One step after the other');
    await user.selectOptions(within(form).getByLabelText('Step to add to section 1'), 'Networks');
    await user.click(within(form).getByRole('button', { name: 'Add to section 1' }));
    await user.click(within(form).getByRole('button', { name: 'Move Networks up' }));
    await user.click(within(form).getByRole('button', { name: 'Add a section' }));
    const titles = within(form).getAllByLabelText('Section title');
    await user.type(titles[1]!, 'Live');
    await user.selectOptions(
      within(form).getByLabelText('Kind of step for section 2'),
      'Live session',
    );
    await user.click(within(form).getByRole('button', { name: 'Add to section 2' }));
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(stepsOf(pathOf(runtime.state, tenant, 'track')!)).toEqual([
        { kind: 'course', ref: 'net' },
        { kind: 'course', ref: 'web' },
        { kind: 'session', ref: 'net', optional: true },
      ]),
    );
    expect(pathOf(runtime.state, tenant, 'track')!.order).toBe('sequential');
    await user.click(await screen.findByRole('button', { name: 'Create a completion badge' }));
    await screen.findByText('Completing this path earns the badge Blue track.');
    expect(
      Object.values(tenantRecognition(runtime.state, tenant).badges).map((b) => b.criteria),
    ).toEqual([{ kind: 'completed', ref: 'track' }]);
    await user.click(screen.getByRole('button', { name: 'Publish' }));
    await runtime.dispatch(
      accessDrafts.grant(tom, tenant, { kind: 'path', id: 'track' }, everyone),
    );

    // Sara sees where she stands and what comes next
    await switchTo(user, 'Sara');
    window.location.hash = '#/paths/track';
    const progress = await screen.findByRole('region', { name: 'Your progress' });
    expect(within(progress).getByText(/0 of 2 required steps done/)).toBeInTheDocument();
    expect(within(progress).getByText(/about 1 h 20 left/)).toBeInTheDocument();
    expect(within(progress).getByRole('link', { name: 'Continue: Networks' })).toHaveAttribute(
      'href',
      '#/courses/net/lessons/net-1',
    );
    expect(within(progress).getByText(/Follow the steps in order/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Live', level: 2 })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Section 1', level: 2 })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Web basics' })).toBeNull();
    expect(screen.getAllByText(/opens after the required steps above/)).toHaveLength(2);

    // Once started, the home page continues the path
    await runtime.dispatch(c.completeLesson(sara, tenant, 'net', 'net-1'));
    expect(await screen.findByText(/1 of 2 required steps done/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Web basics' })).toBeInTheDocument();
    window.location.hash = '#/';
    const next = await screen.findByRole('region', { name: 'Your next step' });
    expect(within(next).getByText('Blue track › Web basics')).toBeInTheDocument();
    expect(within(next).getByRole('link', { name: 'Continue' })).toHaveAttribute(
      'href',
      '#/courses/web/lessons/web-1',
    );
  });
});
