# 3. Recognition, unlocks and rewards are data

Status: accepted

## Context

Competencies, badges, levels and how they map to each other must be added, deleted and
remapped by teachers without a release.

## Decision

- Rules engine: `when` event pattern + `if` conditions + `then` emitted events.
- One generic unlock graph with boolean requirement expressions for every lockable item.
- Badges/levels/competencies modelled as achievements, exportable as Open Badges 3.0.

## Consequences

- Teachers tune progression in the admin UI.
- Rule and graph validation (cycles, unknown ids) must run on save.
