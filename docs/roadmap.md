# Roadmap

Milestones are vertical slices: each ships working, tested features on GitHub Pages.

| #   | Milestone          | Content                                                                                                                                                  |
| --- | ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| M0  | Foundation         | Docs, tooling, CI/CD to Pages, core (events, projections, rules, unlock graph, crypto, store), app shell                                                 |
| M1  | Identity & tenancy | Local profiles and keys, roles, tenants and invites, internal/external affiliation, groups, access grants, IndexedDB persistence, live sync between tabs |
| M2  | Catalog            | Paths → courses → lessons → exercises (quiz, flag), editors and player, sharing, prerequisites and sequential lessons, derived pass/completion events    |
| M3  | Competencies       | Dimensions, ECSF + NICE seed and mapping, skill tree view, sort/filter by dimension                                                                      |
| M4  | Recognition        | Badges, levels, mapping editor, rules editor, unlock graph editor, award explanations                                                                    |
| M5  | Feedback           | Feedback requests, peer/student reviews, consolidation into aptitude points                                                                              |
| M6  | Gamification       | Streaks, points, currency, avatar and shop                                                                                                               |
| M7  | Cyber range        | Connector interface, mock range, lab player, objectives feeding rules                                                                                    |
| M8  | Live sync          | Yjs + IndexedDB + WebRTC transport, encryption on the wire, multi-device demo                                                                            |
| M9  | Interop            | Open Badges 3.0 export, xAPI LRS forwarding; relay + LTI 1.3 when a server is allowed                                                                    |

## Carried over

- Path completion as an event needs rules that fan out over several objects (M4).
- Rich text editor and media uploads (needs storage; links only for now).
- Hiding quiz answers from members who inspect the data (needs a server or commitments).
