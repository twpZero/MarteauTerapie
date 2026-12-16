# 12. ECSF aptitudes rated in live sessions

Status: accepted. Builds on [ADR 3](0003-recognition-as-data.md) (grants come from rules)
and [ADR 8](0008-private-records-and-live-sessions.md) (live sessions).

## Context

Each ENISA ECSF role profile lists its key knowledge and key skills. Organisations want to
assess learners against them, and to grant aptitude points for what teachers observe in
live sessions, through the same points and levels as the rest of the skill tree. ECSF has
no soft-skills section, yet several key skills are about people and conduct ("Work under
pressure", "Collaborate with other team members and colleagues").

The ECSF role profiles document is published under CC BY 4.0, so its text can be reused
with attribution. ENISA publishes it in English only.

## Decision

### One competency per ECSF item

- A new seed bundle, **ECSF key skills and knowledge** (`ecsf-skills`, requires `ecsf`),
  holds the 149 distinct key knowledge and key skill statements of the 12 profiles,
  verbatim. An item listed by several profiles appears once, tagged with each of them, so
  its points count for every profile that needs it.
- A dimension, **Aptitude type**, tells them apart: knowledge (savoirs), know-how
  (savoir-faire) and soft skills (savoir-être). Soft skills are the 16 key skills about
  communication, cooperation, ethics, creativity and composure, as we classed them. The
  dimension is open: an organisation can tag its own competencies with it.
- Items have three levels at the default thresholds (10, 30 and 60 points).
- The 12 profiles now carry ENISA's summary statements instead of our paraphrases, and
  both bundles state the licence and the source.

### Translations on the framework

Competencies, dimensions and values may carry `translations` (`{ fr: { name, description
} }`). Pages show the reader's language and fall back to the text as written. The French
text of the ECSF bundles is our own translation, marked as such; ENISA has not published
one.

### Ratings in live sessions

- `assessment.skills.rated` (object: the session; payload: the learner and a rating from
  0 to 4 per competency) may be emitted by a teacher of the session, or a manager, once
  the session has started, about a learner expected in it, on active competencies.
- The scale is the same for every competency: 1 Discovering (2 points), 2 Developing (10),
  3 Proficient (20), 4 Expert (30). 0 withdraws a rating.
- A rule (`assessment.points`) turns each change into `competency.points.adjusted`. A
  new rating in the same session replaces the earlier one: the rule adds or takes back the
  difference, so correcting a mistake does not inflate points. Ratings in different
  sessions add up, as repeated evidence should.
- The points' evidence keeps the session and the rating, so a learner sees "Rated
  Proficient by Tom in Incident drill" on the skill.

### Public, unlike evaluations

Ratings are not sealed. Rules derive the points from them, and rules never depend on
sealed data; aptitude points were already public within the organisation. The session page
says so, and points teachers to the private evaluation (ADR 8) for remarks.

## Consequences

- Teachers rate from the session page: pick a learner and a job profile, then rate its
  items, grouped by aptitude type, with the learner's current level beside each.
- A **Profile coverage** page shows, per profile and aptitude type, how many items a
  learner has reached (level 1 or more). Staff with `sessions.manage` can look at any
  member's coverage.
- The fixed scale keeps ratings comparable across teachers. An organisation that wants its
  own scale, or points per profile, needs a setting we do not offer yet.
- Points only grow by evidence: a learner rated Discovering in many sessions slowly climbs
  too. Calibrating the scale on real use is carried over.
