# 24. Person page

Status: accepted. Builds on [ADR 22](0022-skill-forge.md) (skill forge). Since
[ADR 33](0033-one-trainer-role-one-profile.md), trainers have the same page.

## Context

What a person has achieved was spread over several pages: badges on one, the forge on
another, profile coverage, learning time and statistics elsewhere, each with its own way
in. Learners asked for one profile to show what they earned; teachers wanted the same view
of a learner without hunting for it.

## Decisions (M53)

- Every member with an account has a page at `/people/:id`, and `/people/me` leads to
  one's own. The main menu has a "My profile" entry.
- The page shows the avatar (when rewards are on), roles, groups and target job; a short
  summary (badges held, skills started, share of the target job reached); the badges with
  the levels reached on badge tracks; and the person's forge, drawn the same way as the
  forge page but with its headings nested under the page's.
- It links to the pages that go deeper: profile coverage, learning time and statistics as
  far as the viewer's statistics scope reaches, and for oneself the portfolio and the
  badges still to earn.
- Who sees whom follows profile coverage: oneself, and any member for those who run
  sessions. Anyone else gets a not-found page, as for other people's records. Names on
  the organisation, groups and group coverage pages link to the page when the viewer may
  open it, and stay plain text otherwise.
- The forge page and the person page share one component, `ForgeView`, which takes the
  person whose levels it draws (or a group); the target job comes from that person.

## Consequences

- A learner's achievements have one address to share with a coach or a manager in the
  same organisation. Sharing outside still goes through the portfolio, which carries
  signed credentials.
- Badges and levels are read the same way as on the badges page, so a revoked badge
  disappears from the person page too.
