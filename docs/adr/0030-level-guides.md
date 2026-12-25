# 30. Level guides

Status: accepted.

## Context

The five levels of every skill (ADR 25) had one sentence per item type: correct, but the
same for every skill, so they told a learner little about what reaching a level looks
like in their own job. The trainer framework already describes each skill level with a
"Can …: criteria" sentence and its micro-badges with a Training Within Industry (TWI)
job breakdown: an important step, key points, the reason and the evidence. Its grades
also give orders of hours of practice.

## Decisions (M61)

- A competency can carry one guide per level: a sentence ("Can …: what shows it"), the
  important step (a verb first), one to six key points, the reason and the evidence.
  Guides are translated per language like names. They are kept when a framework update
  leaves them out, cleared with null, and dropped when the number of levels changes.
- The guides we wrote for the built-in frameworks ship with the app, like its messages,
  and are not copied into the import events: the sync replicator ignores entries over
  256 KiB (a peer must not flood a room), and the ECSF key skills with guides would pass
  that limit. They apply only to competencies imported from their framework, and an
  organisation's own guide comes first. They improve with each version without a new
  import.
- The competency page shows the guide's sentence in place of the general one, and a
  folded TWI sheet under it ("How to reach level n").
- Scale steps can give hours of practice. The industry scale says about 20, 100, 1,000
  and 10,000 hours, then 10,000 and more for level 5. The page says plainly that hours
  are a rough guide: the level shows in how the person does the job. The two usually go
  together, but not always, and nothing is computed from hours.
- Guides describe maturity as it shows at work: level 1 with a guide on a prepared or
  lab case; level 2 alone on common cases; level 3 real cases end to end, choices
  explained; level 4 new or complex cases, coaching others, measured effect; level 5
  improving the practice, with methods or tools others take up.
- The text is ours, in English and French, written from ENISA's key skills (which give
  no levels) and common practice. They cover the 66 ECSF know-how items, the 67 knowledge
  items, the 16 soft skills and the 22 starter skills. Knowledge shows at work too:
  explained with notes, then used on a common case, then relied on in real decisions, then
  taught in its grey zones, then extended. So do soft skills: in a guided situation, then
  alone day to day, then in real and tense ones, then in hard ones while helping others,
  then by shaping how a team or field behaves. Seeds store a level as one line per
  language, `can | step | point // point | why | evidence`, so the 855 levels stay
  readable and are checked by a test.

## Consequences

- Import events stay as small as before; the app grows by the guide text (about 680 kB
  before compression), parsed only for the levels shown.
- Organisations see the guides as soon as they run the new version. The practice hours
  belong to the scale, so they come with the framework update (ECSF key skills "hours",
  starter 2026.5). Their own competencies can carry guides through the import format;
  the editor does not offer them yet.
