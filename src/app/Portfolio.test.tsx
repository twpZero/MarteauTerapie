import { screen, waitFor, within } from '@testing-library/react';
import { competencyDrafts, ecsfItemId, ecsfProfileId } from '@/modules/competency';
import { requestFor } from '@/modules/credentials';
import { recognitionDrafts as r } from '@/modules/recognition';
import { tenancyOf } from '@/modules/tenancy';
import { decodePortfolio, encodePortfolio, portfolioPath } from '@/ui/portfolio/portfolio';
import { acmeWith, importFrameworks, startApp, switchTo } from './testing/journey';

const badge = (name: string) => ({
  name,
  icon: '🛰',
  color: '#1a7f5a',
  audience: 'everyone' as const,
});

describe('portfolio', () => {
  it('lets a learner share a signed portfolio that anyone can check', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await importFrameworks(user);
    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenancyOf(runtime.state).tenants[org]!.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => !m.roles.includes('owner'))!.userId;
    await runtime.dispatch(r.saveBadge(tom, org, 'recon', badge('Recon ready')));
    await runtime.dispatch(r.saveBadge(tom, org, 'helper', badge('Helper')));
    await runtime.dispatch(r.award(tom, org, 'recon', sara));
    await runtime.dispatch(r.award(tom, org, 'helper', sara));
    await runtime.dispatch(
      competencyDrafts.grant(tom, org, ecsfItemId('soft', 'Work under pressure'), sara, {
        points: 100,
      }),
    );
    await runtime.dispatch(competencyDrafts.setTarget(sara, org, ecsfProfileId('responder')));

    // One of the badges gets an Open Badges credential, signed on Tom's device
    await user.click(await screen.findByRole('link', { name: 'Integrations' }));
    await user.click(
      await screen.findByRole('button', { name: 'Issue credentials from this device' }),
    );
    await screen.findByTestId('issuer-did');
    await switchTo(user, 'Sara');
    window.location.hash = '#/badges/recon';
    await user.click(await screen.findByRole('button', { name: 'Get the credential' }));
    await screen.findByTestId('credential-pending');
    await switchTo(user, 'Tom');
    await waitFor(
      () => expect(requestFor(runtime.state, org, sara, 'recon')?.issued).toBeTruthy(),
      {
        timeout: 5000,
      },
    );

    // Sara builds her portfolio from the badges page
    await switchTo(user, 'Sara');
    window.location.hash = '#/badges';
    await user.click(await screen.findByRole('link', { name: 'Share my portfolio' }));
    expect(
      await screen.findByLabelText('Badges (2, of which 1 with a verifiable credential)'),
    ).toBeChecked();
    expect(screen.queryByLabelText('My trainer rank')).toBeNull();
    const preview = screen.getByRole('article', { name: 'Sara' });
    expect(within(preview).getByText(/^ACME · made on/)).toBeInTheDocument();
    expect(within(preview).getByText('Cyber Incident Responder')).toBeInTheDocument();
    expect(within(preview).getByText('Aiming for')).toBeInTheDocument();
    expect(within(preview).getByText('Verifiable credential')).toBeInTheDocument();
    expect(within(preview).getByText('Helper')).toBeInTheDocument();

    await user.click(screen.getByRole('checkbox', { name: /^Job profile coverage/ }));
    expect(within(preview).queryByText('Cyber Incident Responder')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Create a share link' }));
    expect(await screen.findByText('Link copied.')).toBeInTheDocument();
    const url = (screen.getByLabelText('Share link') as HTMLInputElement).value;
    expect(url).toContain('#/portfolio/shared?d=');

    // Anyone with the link sees it checked
    const hash = url.slice(url.indexOf('#'));
    window.location.hash = hash;
    expect(
      await screen.findByText('Signed by its holder: nothing was changed since it was shared.'),
    ).toBeInTheDocument();
    const shared = screen.getByRole('article', { name: 'Sara' });
    expect(
      await within(shared).findByText(/^Verified credential from ACME/, {}, { timeout: 5000 }),
    ).toHaveTextContent('issued to the holder of this portfolio.');
    expect(within(shared).getByText('Recon ready')).toBeInTheDocument();
    expect(within(shared).queryByText('Cyber Incident Responder')).toBeNull();

    // A changed portfolio, and a broken link, are told apart
    const signed = (await decodePortfolio(new URLSearchParams(hash.split('?')[1]).get('d')!))!;
    const forged = await encodePortfolio({
      ...signed,
      profiles: [{ name: 'CISO', reached: 9, total: 9 }],
    });
    window.location.hash = `#${portfolioPath(forged)}`;
    expect(
      await screen.findByText(
        "The signature doesn't match: this portfolio was changed after it was shared.",
      ),
    ).toBeInTheDocument();
    window.location.hash = `#${portfolioPath('broken')}`;
    expect(
      await screen.findByText('This link or file is damaged or incomplete. Ask for it again.'),
    ).toBeInTheDocument();
  }, 20_000);
});
