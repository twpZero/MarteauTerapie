# 32. One course, two languages

Status: accepted.

## Context

The interface and the skills exist in English and French, but a course had one text. A
bilingual organisation had to copy it, which split progress, badges and statistics in two.

## Decisions (M63)

- A course or path says which language it is written in (`language`), and which others it is
  published in (`languages`). Lessons and exercises follow their course. Content from before
  doesn't say; its editor is asked when they first translate it.
- Translations are kept passage by passage, beside the original and never inside it. A
  passage's key is its path in the item, with list entries by id
  (`questions/q1/choices/c2/text`), so moving a block or a question keeps its translation.
- `catalog.translation.saved` carries only the passages that change: two people can
  translate the same lesson, and content stays under the size sync allows. Whoever can edit
  a course can translate it.
- Each exercise kind lists its translatable texts. Right answers, flags and pass scores are
  never among them, and grading always uses the original: a grade can't depend on the
  language.
- Each translated passage keeps a fingerprint of the original it was made from. When the
  original changes, the passage is "to review". Readers keep the translation, are told the
  original changed, and can open it.
- Editors publish a version when it is ready. A passage without a translation, or only
  suggested, shows in the original, marked with its language for screen readers.
- Pages read content through `catalogIn(state, locale)`, a view of the catalog with the
  published translations in place (`useReaderState`, `useReading`). Forms that save content
  use the plain state, or they would write the translation over the original.
- Certificates, verifiable badges and xAPI statements keep the original's titles: an
  official document must not change with its reader.

## Suggestions (M64)

- A first version can come from the browser's own `Translator`, behind the `TextTranslator`
  port. It runs on the device: no account, no cost, and no course sent to a service. It
  exists in Chrome (138) and Edge (148) on computers; elsewhere the page says so and the rest
  works the same.
- Only passages without a translation are suggested. One that fell behind keeps the text a
  person wrote.
- A suggestion is saved as `suggested` and stays out of what learners read until an editor
  accepts or rewrites it, one by one or a lesson at a time.
- Markdown is translated line by line. Code blocks are left alone, and a line whose code,
  links or bold marks don't come out intact stays in the original. Games, videos and PDFs
  are left to people.

## Files for translators (M65)

- Texts leave and come back as XLIFF 1.2, which translation tools read more widely than 2.x.
  One file per course or path: a group per item, a unit per passage, with its state and
  longest length. Games and PDFs are not in it.
- Importing shows what would happen first: how many passages, which ones translate an
  original that changed, replace a translation, or no longer exist. Nothing is saved before.
- A passage's fingerprint is taken from the source text in the file, so one that changed
  meanwhile comes back "to review". Units a tool marks as unfinished come back as
  suggestions.
- A file is refused when it is over 5 MB, malformed, has a DOCTYPE, or is for other content
  or another language. Addresses and documents in a file are never taken.

## Consequences

- One progress, one set of statistics and badges, whatever the language.
- Another language is one entry in `LOCALES`, plus its interface strings.
- The page can say that a passage changed, not what changed in it.
- Devices on an older version ignore translations and show the original.
