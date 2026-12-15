# Contributing

## Layers

```
src/
  core/      framework-free engine (events, projections, rules, unlock graph, crypto, store)
  modules/   one folder per domain module (catalog, competency, recognition...)
  adapters/  implementations of core interfaces for a platform (browser: IndexedDB...)
  ui/        React components, pages and hooks
  app/       composition root: registers modules, routes, bootstraps the runtime
```

Imports only go downward: `app → ui → modules → core`, and `app → adapters → core`. ESLint fails the build otherwise.
`core` never imports React or browser-only APIs outside adapters.

## Adding a feature

1. Create `src/modules/<name>/` with an `index.ts` exporting a `defineModule({...})`.
2. Name event types `<module>.<entity>.<verb-past-tense>` (`catalog.lesson.completed`) and
   give each an xAPI verb IRI (see `Verbs` in `core/events/verbs.ts`).
3. Validate payloads in `validate`, and put permission checks in `authorize`: it runs on
   dispatch **and** on replay, so it must only read the given state.
4. Read models are projections: pure, deterministic, no mutation, no `Date.now()`,
   no randomness. Use the event's `time`/`hlc` if time matters.
5. Rewards and side effects are **rules** (data), not code in projections.
6. Register the module in `src/app/createRuntime.ts`.
7. UI goes in `src/ui/`, reads state with `useProjection` and acts with `runtime.dispatch`.
8. Add every user-facing string to both `en` and `fr` in `src/ui/i18n/messages.ts`.

Never change the meaning of an existing event type: events are stored forever.
Add a new type (or a `v2` payload field) instead.

## Tests

- Every module gets scenario tests: given events, when command, then events and state.
  Use `harness()` (signed runtime with users) or `acme()` (a ready organisation with an
  owner, admin, teachers, internal and external students) from `src/modules/testing`.
- Permission checks go through `can()` (capabilities) and `canAccess()` (content). Never
  test role names directly in a module.
- Core and modules must keep coverage above the thresholds in `vite.config.ts`.
- Key user journeys get a Playwright test in `e2e/`.
- UI tests use Testing Library and query by role and label (accessibility first).

Definition of done: `npm run check` and `npm run e2e` pass, docs updated when behaviour or
architecture changes, new decisions recorded as an ADR in `docs/adr/`.

## Git

- Branches: `feature/…`, `fix/…`, `chore/…`, `refactor/…`, `docs/…`, short kebab-case.
- Commits: imperative subject under 60 characters, one logical change per commit,
  body explains why when it is not obvious.
- Pull requests target `main`; CI must be green before merging.
