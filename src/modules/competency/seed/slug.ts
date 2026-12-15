/** "Cybersecurity Legal Advice" -> "cybersecurity-legal-advice" (stable seed ids). */
export const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/\([^)]*\)/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
