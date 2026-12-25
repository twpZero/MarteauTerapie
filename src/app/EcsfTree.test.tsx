import { screen, waitFor, within } from '@testing-library/react';
import { competencyDrafts, ecsfSkills } from '@/modules/competency';
import { tenancyOf } from '@/modules/tenancy';
import { createProfile, importFrameworks, startApp, openPage } from './testing/journey';

describe('ECSF skill tree', () => {
  it('nests the ECSF items and says what each one builds on', async () => {
    const { user, runtime } = await startApp();
    await createProfile(user, 'Olga');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await importFrameworks(user);

    // The tree nests the pentester's path under its foundations
    await openPage(user, 'Skills');
    await user.click(await screen.findByRole('link', { name: 'List' }));
    const tools = await screen.findByRole('link', {
      name: 'Use penetration testing tools effectively',
    });
    const branch = tools.closest('li')!;
    expect(
      within(branch).getByRole('link', { name: 'Identify and exploit vulnerabilities' }),
    ).toBeInTheDocument();

    await user.click(within(branch).getByRole('link', { name: 'Conduct ethical hacking' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Conduct ethical hacking' }),
    ).toBeInTheDocument();
    const facts = screen.getByText('Builds on', { selector: 'dt' })
      .nextElementSibling as HTMLElement;
    expect(facts).toHaveTextContent(
      'Understand, practice and adhere to ethical requirements and standards',
    );
    expect(screen.getByText('Best learnt after:').closest('p')).toHaveTextContent(
      'Identify and exploit vulnerabilities, Understand, practice and adhere',
    );
    expect(screen.getByText('Sub-skills', { selector: 'dt' })).toBeInTheDocument();

    // An organisation that imported an older version is offered the update
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const olga = Object.values(tenancyOf(runtime.state).tenants[tenant]!.members)[0]!.userId;
    await runtime.dispatch(
      competencyDrafts.importFramework(olga, tenant, { ...ecsfSkills, version: '1.0' }),
    );
    window.location.hash = '#/competencies/manage';
    expect(await screen.findByText('Version 1.0 imported; this one is newer.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: `Update: ${ecsfSkills.name}` }));
    await waitFor(() => expect(screen.getAllByText('Imported')).toHaveLength(5));

    // Managers set the order for their own competencies
    await user.click(screen.getByRole('button', { name: 'New competency' }));
    const form = screen.getByRole('form', { name: 'New competency' });
    await user.type(within(form).getByLabelText('Name'), 'Packet crafting');
    const add = within(form).getByLabelText('Add a competency it builds on');
    await user.selectOptions(add, 'Networking fundamentals');
    await user.selectOptions(add, 'Linux administration');
    await user.click(within(form).getByRole('button', { name: 'Remove Linux administration' }));
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    await user.click(await screen.findByRole('link', { name: 'Packet crafting' }));
    const builds = await screen.findByText('Builds on', { selector: 'dt' });
    expect(builds.nextElementSibling).toHaveTextContent(/^Networking fundamentals$/);
  });
});
