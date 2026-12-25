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

## Consequences

- One progress, one set of statistics and badges, whatever the language.
- Another language is one entry in `LOCALES`, plus its interface strings.
- The page can say that a passage changed, not what changed in it.
- Devices on an older version ignore translations and show the original.
