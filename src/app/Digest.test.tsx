import { screen, waitFor, within } from '@testing-library/react';
import { competencyDrafts } from '@/modules/competency';
import { recognitionDrafts } from '@/modules/recognition';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, importFrameworks, startApp, switchTo } from './testing/journey';

describe('since your last visit', () => {
  it('shows what happened while the learner was away, until they dismiss it', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await importFrameworks(user);
    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenancyOf(runtime.state).tenants[org]!.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => !m.roles.includes('owner'))!.userId;
    // Sara's last visit on this device ended a while ago
    localStorage.setItem(`mt.visit.${org}.${sara}.last`, String(Date.parse('2026-01-01')));

    await runtime.dispatch(competencyDrafts.grant(tom, org, 'networking', sara, { points: 25 }));
    await runtime.dispatch(
      recognitionDrafts.saveBadge(tom, org, 'helper', {
        name: 'Helper',
        icon: '🤝',
        color: '#1a7f5a',
        audience: 'everyone',
      }),
    );
    await runtime.dispatch(recognitionDrafts.award(tom, org, 'helper', sara));

    await switchTo(user, 'Sara');
    window.location.hash = '#/';
    const digest = await screen.findByRole('region', { name: 'Since your last visit' });
    expect(within(digest).getByText(/^Since .*2026/)).toBeInTheDocument();
    expect(within(digest).getByRole('link', { name: '+25 aptitude points' })).toHaveAttribute(
      'href',
      '#/competencies',
    );
    expect(
      within(digest).getByText(/Networking fundamentals \+25 \(level \d\)/),
    ).toBeInTheDocument();
    expect(within(digest).getByRole('link', { name: 'New badge: 🤝 Helper' })).toHaveAttribute(
      'href',
      '#/badges/helper',
    );

    await user.click(within(digest).getByRole('button', { name: 'Got it' }));
    await waitFor(() =>
      expect(screen.queryByRole('region', { name: 'Since your last visit' })).toBeNull(),
    );
    // Back as Tom: his first visit here, nothing to show
    await switchTo(user, 'Tom');
    window.location.hash = '#/';
    await screen.findByRole('region', { name: 'Needs you' });
    expect(screen.queryByRole('region', { name: 'Since your last visit' })).toBeNull();
  });
});
