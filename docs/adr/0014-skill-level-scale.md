# 14. A five-level scale for skills, aligned with the industry

Status: accepted. Builds on [ADR 12](0012-ecsf-aptitudes.md) (ECSF aptitudes) and
[ADR 10](0010-trainer-programme.md) (the trainer stars).

## Context

ECSF items and the starter skills had three levels with nothing to say what a level
means. The trainer framework already rates on five stars, each with a Dreyfus stage and a
sentence per skill, and trainers and learners asked for the same for skills: a level
should say what a person does, and which training usually gets them there.

## Decisions

- Skills use **five levels**, named like the trainer stars (Discovery, Application,
  Mastery, Expertise, Reference) and matched with the **Dreyfus** stages (Novice to
  Expert) and the **e-CF** proficiency levels e-1 to e-5 (EN 16234-1). ECSF is built on
  e-CF, so a level reads the same way in an ECSF role profile, a job description or an HR
  grid.
- Each level names the **training usually followed** to get there: an introduction, a
  foundation certification, a practitioner course (including SecNumedu-FC courses), an
  advanced specialist certification, then expert work. Certifications are examples, not
  requirements: points and grants still decide the level.
- A **level scale** is part of a framework bundle (`scales`), like dimensions and values,
  and each competency names the scale that describes it (`scale`). Organisations get it
  through the usual framework update, and their own frameworks can bring their own scale.
  A competency must have as many levels as its scale has steps; the integrity check
  refuses anything else.
- Sentences are written **per item type** (knowledge, know-how, soft skill, and a general
  one for skills with no type), in English and French: twenty sentences rather than
  more than 800 for 171 items. They are consistent, short enough to review, and the item's
  own name and description give the specifics.
- Moving from three to five levels keeps everyone's level: the default thresholds grow
  (10, 30, 60, 100, 150), so the first three don't move, and grants up to level 3 stay
  valid. Points earned past 60 now count towards levels 4 and 5.
- The skill page shows the five levels with their stage, e-CF level, points needed,
  sentence and usual training, and marks the learner's level and the next one.

## Considered

- SFIA: seven levels of responsibility, a poor fit for knowledge items and for five-star
  trainer ratings.
- A sentence per item and level: about 850 sentences per language, long to write and to
  keep consistent. Organisations can still write their own scale.
- Keeping the scale in code: organisations couldn't adapt it, and an import couldn't carry
  it.
