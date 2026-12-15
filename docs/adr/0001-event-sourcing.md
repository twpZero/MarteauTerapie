# 1. Event sourcing as the core model

Status: accepted

## Context

Every action must be recordable, replayable and able to trigger grants (competencies,
badges, levels, points). Rules and mappings change over time.

## Decision

The append-only event log is the only source of truth. State is derived by pure
projections. Events follow the xAPI shape so they can be forwarded to an LRS.

## Consequences

- Audit, replay and "why did I get this badge" come for free.
- New features replay old history.
- Requires deterministic projections and rules; enforced by tests.
- Personal data deletion needs crypto-shredding.
