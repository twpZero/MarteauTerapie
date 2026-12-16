# 21. Skill tree and recommended order

Status: accepted. Builds on [ADR 14](0014-skill-level-scale.md) (five levels).

## Context

The ECSF lists key knowledge and key skills for each of its 12 role profiles, 149 items
once merged, without any order between them. Imported as is, they made a flat list:
nothing told a learner where to start, or what a skill rests on.

Competencies already had a parent (their place in the tree) and optional requirements
(`requires`) that lock them until met. Locks suit a few curated steps; across a whole
framework they block people who arrive with experience.

## Decisions

### A recommended order that never locks (M37)

- A competency can list what it builds on (`buildsOn`), besides its parent. Together
  they are its foundations (`foundationsOf`): learnt first, ideally, and nothing more.
  Levels and ratings are never held back by them.
- The framework stays consistent: links point at existing competencies, at most 10 each,
  and foundations never loop.
- The competency page lists what it builds on and what it leads to, and, while the
  learner hasn't started it, which foundations they haven't started either.
- Managers edit the links in the competency editor.

### Our reading of the ECSF (M37)

- 13 roots: networks, operating systems, programming, threats, standards, law,
  technologies and management practices, and five soft skills (collaboration, ethics,
  method, creativity, working under pressure).
- Every other item has one parent and up to two more foundations, written in
  `seed/ecsfTree.ts` by the start of each item's English text. Parent chains go up to nine steps,
  from networks to ethical hacking, from standards to an information security
  management system.
- The links are ours, not ENISA's, and the framework's note says so. The bundle's
  version moved to 1.1: organisations that imported 1.0 are offered the update on the
  manage page, and nothing else of theirs changes.

## Consequences

- A learner sees where an item sits and what to learn first, without being blocked.
- Organisations keep `requires` for the few steps that must be locked.
- An organisation that disagrees with a link edits it; a later update of the bundle puts
  the built-in links back.
