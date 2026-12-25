# 22. Skill forge

Status: accepted. Builds on [ADR 21](0021-skill-tree-and-recommended-order.md) (skill tree
and recommended order).

## Context

The skill tree page lists competencies as nested text. It answers "where is this skill",
not "how far along am I, and what's next". Games solved that long ago with talent trees:
a few branches to choose from, tiles that light up, a clear next step. Learners asked for
that feel, on the platform's theme: a hammer that mends, _marteau thérapie_.

## Decisions

### Branches and tiers (M39)

- The forge (first at `/competencies/forge`, see M68) shows a wheel of branches around a hammer-and-anvil
  hub. Branches are the values of a dimension: the 12 ECSF role profiles, or the three
  aptitude types, switched by one toggle. The learner's target job opens first.
- Each keystone shows how much of its branch is started, as a ring.
- A branch lays its competencies out in tiers: an item sits one tier below its deepest
  foundation in the same branch (parent or what it builds on), near those foundations, so
  links stay short. Foundations outside the branch don't count.

### Tiles (M39)

- Tiles are octagons drawn in SVG, generated from the competency id: a glyph from a set of
  workshop tools and marks (hammer, anvil, nail, spark, chisel, cog, cracked shield,
  mended heart, bolt, lock, wall, tongs), a rim coloured by aptitude type, and one rivet
  per level, lit up to the level reached. The art is ours; no game's assets or layout are
  reused.
- Four states: forged (earned), ready to start (every foundation started), not started,
  and locked (its requirements aren't met). Links from forged tiles glow.
- The board keeps a dark workshop look in both themes. The ready glow stops for people
  who prefer reduced motion.

### Accessible as a page, not only a picture (M39)

- Keystones are buttons with their progress in their name; tiles are links to the skill,
  named with their level and state, reachable with Tab. Pointing at or focusing a tile
  shows it in a side panel: name, level, state, what it builds on.

### The first view of the skills (M68)

- The forge opens at `/competencies`. The text list is the second view, at
  `/competencies/list`, one click away: a **Forge | List** switch heads both, with the same
  title and links. The forge answers "how far am I, what's next", which is what people come
  for; the list is for searching, filtering and grouping.
- `/competencies/forge` redirects with its `group` parameter.
- The forge offers only the ways to split it that the framework has. Before any framework,
  both views say how to start, and link to it for those who may.

## Consequences

- The forge reads the same competencies and standings as the skill tree: nothing new is
  stored.
- Branches with many roots are wide; the board scrolls sideways on small screens.
- Any dimension could become a set of branches later.

## Amendment: NICE work roles (M41)

- A third arrangement uses the NICE dimension. The wheel shows its five categories; a
  "Work role" select narrows the open category to one of its roles, or shows them all.
- NICE has no items of its own, so a NICE branch also takes the items of the ECSF
  profiles the crosswalk relates to it (Vulnerability Analysis brings the Penetration
  Tester items), next to skills tagged with the role directly, such as starter skills.
  The crosswalk is read both ways and only for NICE: job roles and aptitudes still show
  what is tagged with them.
- A target job that is a NICE work role opens its category with that role chosen.
- The NICE arrangement shows only once the NICE framework is imported.

## Amendment: the class forge (M45)

- Staff who run sessions can draw the forge of a group ("Whose forge", or the link on
  the group coverage page). The URL keeps the group, so a forge can be shared with a
  co-teacher.
- A group's tile is lit once at least half its learners started the skill, the threshold
  the coverage page already uses for gaps; its rivets show the share of the group. A tile
  glows ("ready for the group") when what it builds on is lit: those are the natural
  candidates for the next session's focus, and the side panel plans a session on one
  in a click.
- A group forge has no locked state: locks belong to each learner.
- It shows what the coverage page already shows to the same people, as a picture: no new
  access and nothing stored.

## Amendment: wide branches wrap (M49)

- A branch used to lay each tier on one row. Knowledge and know-how hold sixty-odd items,
  so the board ran far past the screen: the side panel covered the right-hand tiles and a
  phone showed three of them. A tier now wraps over as many rows as the board's measured
  width needs, filled evenly (four items over a limit of three make two rows of two),
  with short rows centred and a wider gap between tiers than between the rows of one
  tier.
- The board measures itself and follows resizes, so the same branch shows eight or nine
  tiles across on a desk and three on a phone. The side panel moves below the board under
  900 pixels.
- On a phone the branch picker is a row of keystones rather than a wheel; it had fallen
  back to a column.

## Amendment: links that read on a phone (M52)

- Links were straight lines from one tile's centre to another's. On a board three tiles
  wide, a link spanning several rows ran behind every tile in its way, so a column of
  unrelated tiles looked like a chain and the branch read as a tangle. A link to the next
  row now curves across the gap between the two rows; a longer one turns into the gap
  between two columns beside its foundation, runs down it, then along the gap above its
  skill. Short rows are centred on whole columns so those gaps stay free in every row.
- Pointing at a tile, reaching it with Tab or tapping it draws its links over the others
  and dims the rest. A touch screen has no hover, so there the first tap shows the tile
  and the second opens it; a mouse or the keyboard opens it at once, as before.
- The side panel lists what the tile builds on and what it opens the way to, as links to
  those skills. Under 900 pixels it stays at the bottom of the screen while the board
  scrolls, rather than waiting below a board two thousand pixels tall.
