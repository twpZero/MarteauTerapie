import { screen, waitFor, within } from '@testing-library/react';
import { attachmentOf, catalogDrafts as c, lessonOf } from '@/modules/catalog';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, startApp } from './testing/journey';

const file = (name: string, text: string, type = 'application/pdf') =>
  new File([text], name, { type });

describe('PDFs in lessons', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:pdf');
    URL.revokeObjectURL = vi.fn();
  });

  it('adds a PDF to a lesson when the lesson is saved, and shows it to learners', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, []);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const tom = Object.values(tenancyOf(runtime.state).tenants[tenant]!.members)[0]!.userId;
    await runtime.dispatch(
      c.createCourse(tom, tenant, 'web', { title: 'Web basics', classification: 'internal' }),
    );
    await runtime.dispatch(c.createLesson(tom, tenant, 'web', 'l1', 'HTTP'));
    window.location.hash = '#/courses/web/lessons/l1/edit';
    const form = await screen.findByRole('form', { name: 'Edit lesson' });
    const input = within(form).getByLabelText('Add a PDF');

    await user.upload(input, file('slides.txt', 'hello', 'application/pdf'));
    expect(await within(form).findByRole('alert')).toHaveTextContent("slides.txt isn't a PDF.");
    await user.upload(input, file('big.pdf', '%PDF-' + 'a'.repeat(5_000_000)));
    expect(within(form).getByRole('alert')).toHaveTextContent('big.pdf is larger than 5 MB');

    await user.upload(input, file('Handout.pdf', '%PDF-1.7\nhello'));
    const title = await within(form).findByLabelText('Document title');
    expect(title).toHaveValue('Handout');
    expect(
      within(form).getByText(/Handout\.pdf · 1 KB · sent when you save the lesson/),
    ).toBeInTheDocument();
    expect(within(form).queryByRole('alert')).toBeNull();
    // Nothing is in the log until the lesson is saved
    expect(Object.keys(runtime.state.get<{ attachments: object }>('catalog').attachments)).toEqual(
      [],
    );
    await user.clear(title);
    await user.type(title, 'HTTP handout');
    await user.click(within(form).getByRole('button', { name: 'Save lesson' }));
    await within(form).findByRole('status');
    const block = lessonOf(runtime.state, tenant, 'l1')!.blocks[0]!;
    expect(block).toMatchObject({ type: 'pdf', title: 'HTTP handout' });
    const saved = attachmentOf(
      runtime.state,
      tenant,
      (block as { attachment: string }).attachment,
    )!;
    expect([saved.name, saved.size, atob(saved.data)]).toEqual([
      'Handout.pdf',
      14,
      '%PDF-1.7\nhello',
    ]);
    expect(within(form).getByText('Handout.pdf · 1 KB')).toBeInTheDocument();

    window.location.hash = '#/courses/web/lessons/l1';
    expect(await screen.findByTitle('HTTP handout')).toHaveAttribute('src', 'blob:pdf');
    const download = screen.getByRole('link', { name: 'Download the PDF (1 KB)' });
    expect(download).toHaveAttribute('download', 'Handout.pdf');
    await waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled());
    const blob = vi.mocked(URL.createObjectURL).mock.calls[0]![0] as Blob;
    expect(blob.type).toBe('application/pdf');
  });
});
