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

### The starter skills, revised (M38)

- The starter skills keep their five locks (reconnaissance, exploitation, incident
  handling, architecture, leadership), each a step an organisation chose to enforce when it
  imported them.
- What was missing were the links that don't lock: threat intelligence builds on OSINT
  and log analysis, forensics on Linux and Windows, cloud security on networking and
  Linux, secure development on cryptography, and so on. Eight skills stay foundations.
- The bundle's version moved to 2026.3. NICE has work roles only, no competencies, so it
  has nothing to link.

### No locks in the starter skills (M47)

- The five locks are gone; superseded M38's choice to keep them. A lock held a skill at
  level 0 even when a teacher granted a level or the learner earned the points, so real
  evidence was thrown away (someone already handling incidents at work could not be
  credited), and locked and recommended skills behaved differently for no visible reason.
- Each formerly locked skill is now recommended after its foundations: its parent, which
  matched four of the five locks, plus Linux for exploitation. Leadership asked for level
  2 of risk management; a recommendation has no level, so it follows risk management.
- Version 2026.4 clears these five locks when an organisation takes the update. Locks an
  organisation added on other skills stay: the bundle only clears what it once set.
- Locks remain available for any competency an organisation wants to gate, in the skill
  editor or in its own bundles.

## Consequences

- A learner sees where an item sits and what to learn first, without being blocked.
- Organisations keep `requires` for the few steps that must be locked.
- An organisation that disagrees with a link edits it; a later update of the bundle puts
  the built-in links back.
