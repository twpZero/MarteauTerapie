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
