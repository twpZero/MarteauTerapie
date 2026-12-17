# 28. Role spaces: three clicks to any page

Status: accepted. Replaces the flat menu of M1 to M58.

## Context

The menu had grown to seventeen links in one bar, shown in the order the features
arrived. Teachers, learners and administrators saw the same list, wrapped over two lines
on a laptop and four on a phone. Pages such as the catalog gaps, the access grid or the
recognition rules were only reachable through a link inside another page, so people
asked where things were.

## Decisions (M59)

- The app has five places, by what people come to do: **Home**, **Learn**, **Teach**,
  **Manage** and **Me**. Each space lists the pages it holds as tabs, filtered by the
  person's roles; a space with no tab for them is not shown (a learner sees Home, Learn
  and Me).
- Every page is at most three clicks away: the space, its tab, then the item. A space's
  own address (`/learn`, `/teach`, `/manage`, `/me`) shows its tabs again as cards with
  one line on what each holds, for people who do not know the names yet.
- One description of the spaces (`useSpaces`) feeds the main menu, the tabs and the
  landing cards. `placeOf` finds the space and tab of any address: an exact tab address
  first, then the longest pattern a tab claims (`/courses/*` belongs to Courses), so
  deep pages keep the right space and tab highlighted.
- Pages that change meaning with the role go where that role looks: Sessions is under
  Learn for learners and under Teach for staff; Learning time is the team view under
  Teach for statistics viewers and the person's own time under Me for everyone else.
- On wide screens the spaces are a bar at the top. Under 44rem they become a bar fixed
  at the bottom with an icon over each label, within reach of the thumb; the tabs scroll
  sideways and the header keeps the brand on one line and the pickers on the next.
- Home keeps what needs the person now (set-up checklist, inbox, digest, next step,
  target job). Creating or joining another organisation folds into one closed section
  once the person belongs to one.

## Consequences

- Links between pages stay where they help (a course's "← Catalog", the gaps page from
  a course), but no page depends on them to be found.
- The tests open pages through the menu the way people do (`openPage` in the app and
  end-to-end helpers), so a page missing from its space fails a journey.
- A new page must be added to `useSpaces` with an "about" line in both languages.
