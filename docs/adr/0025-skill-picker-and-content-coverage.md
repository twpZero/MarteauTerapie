# 25. Skill picker and content coverage

Status: accepted. Builds on [ADR 21](0021-skill-tree-and-recommended-order.md) (skill tree)
and [ADR 22](0022-skill-forge.md) (skill forge).

## Context

Teachers attach skills in two places: the skills a course, lesson, exercise or path grants,
and the focus of a session. The first was a drop-down of every skill in the framework,
around three hundred once ECSF and NICE are imported, sorted by name; the second a search
on names only. Neither said whether a skill was already taught elsewhere, nor where the
learners stood, so teachers picked blind and duplicated what existed.

## Decisions (M54)

- One picker (`SkillPicker`) serves both places. It finds skills by words in their name,
  description or the names of their areas, or by browsing an area: an ECSF job profile,
  an aptitude type, a NICE category or work role (NICE borrows ECSF items through the
  crosswalk, as the forge does).
- Each result shows its aptitude type and what already teaches it: the courses (first two
  named), paths and sessions. A skill no course teaches carries a "No course yet" mark,
  and a box narrows the list to those gaps.
- Given learners (the groups a session is for), each result also says how many of them
  started it, so a teacher sees both what the catalog misses and what the class needs.
- The query behind it, `contentCoverage` in the competency module, maps each skill to its
  courses (through their lessons and exercises too), paths and sessions, archived content
  and cancelled sessions aside. It is a read model over existing events: nothing new is
  stored.
- Results come twenty at a time in a scrolling list, each with an "Add" button named after
  the skill. For a course, the chosen skill then takes a level and points before it is
  granted, as before.
- A fieldset no longer grows to its widest child and a drop-down no longer exceeds its
  container: the long option names of the framework had pushed the course editor off the
  side of the screen, on a desk as on a phone.

## Amendment: what the catalog misses (M55)

- Teachers could see a group's gaps (group coverage) but not the catalog's: which skills of
  a job profile no course teaches. A page, "What the catalog misses" (`/catalog/gaps`),
  answers that for authors and those who run sessions, from the catalog and the skills
  pages.
- It takes an area (ECSF job profile, aptitude type, NICE category or work role, or every
  skill) and optionally a group, both kept in the address so a view can be shared. A
  summary counts the area's skills, those a course teaches and those none does, and how
  many of the latter sessions at least work on.
- The table lists the gaps (or every skill on demand), each with its courses (drafts
  marked), paths and sessions and, for a group, how many of its learners started it. Gaps
  come first, then what the group started least.
- Chosen skills become a draft course in one step: an unpublished course, titled by the
  teacher or after the area, that grants each skill at level 1 with 10 points, opened in
  the editor to build it out. With a group, they can instead become the focus of a new
  session, within the limit any session has on its focus. The panel with these actions stays at
  the bottom of the screen while the list scrolls.
- It reads the same `contentCoverage` as the picker, and writes only the usual course and
  alignment events: nothing new is stored.

## Amendment: levels and foundations (M56)

- A course that teaches the basics of a skill does not teach the skill: counting it as
  covered hid most of what was really missing. `contentCoverage` now gives each skill a
  `reach`, the highest level a learner gets by finishing every course and path aligned with
  it: the best level an alignment grants, or what all their points add up to against the
  skill's thresholds, whichever is higher.
- The gaps page sorts skills in three: not taught at all, some levels only, every level.
  The summary counts each, and the list shows by default every skill with levels still
  missing (with a choice of only those with no course, or every skill). Each row draws the
  levels taught as pips and names the last one when the skill's scale has names ("Up to
  level 1 of 5 (Discovery)").
- Each row lists what the skill builds on (its parent and builds-on links, as in the forge)
  and how far each is taught, flagging those no course teaches. When chosen skills build
  on untaught ones, step by step, the action panel says how many and adds them to the
  choice in one click, so a course does not start above its own foundations.
- A drafted course now grants each skill at the first level nothing teaches yet, not at
  level 1: one that follows a basics course is drafted at level 2.
- The picker adds how far courses take each skill to what it shows ("level 1/5").
