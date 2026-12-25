# 31. One look: the forge

Status: accepted.

## Context

The interface grew page by page. It worked, but every link, button and tag shared one green,
so nothing stood out; two bars of navigation sat above each page; the phone header took two
rows; the home page opened on a slogan rather than on what to do. The skill forge (ADR 22)
was the only page with an identity.

## Decisions (M62)

- The forge gives the whole app its look: cold steel surfaces, one ember accent, octagons
  for marks (courses, lessons, levels, days). The accent means "do this" or "you are here",
  and nothing else. Green means "earned". Links are text with an ember underline.
- Colours are tokens in `styles.css`, with a light and a dark set that follow the system.
  Text keeps a contrast of 4.5:1 or more on every surface, in both.
- One typeface, Archivo, variable in weight and width: wide for titles, normal for text. It
  ships with the app: no request to a font service.
- Icons come from Lucide, bundled one by one, in place of emoji that change with the system.
  Emoji stay where people chose them: avatars, badges, coins.
- Wide screens have one sidebar: the five spaces, the pages of the current space, then sync,
  points, profile and language. Below 60rem, the same markup becomes a slim bar, a strip of
  tabs and a bar of spaces at the bottom; pickers fold behind one button. Only CSS changes.
- Home starts with the next step, then what waits for the person, then the setup. Their
  target job and news sit beside them.
- A card with one destination is clickable as a whole, through its title's link.
- Rare or risky actions, such as cancelling a session, open from a button instead of
  showing their form all the time.

## Consequences

- The font adds about 90 kB to a first visit in English or French, cached afterwards.
- New pages reuse the tokens and `page-head`, `card`, `card-link`, `inline`, `tag` rather
  than their own colours.
- `e2e/layout.spec.ts` checks the sidebar, the phone layout and that no page scrolls
  sideways.
