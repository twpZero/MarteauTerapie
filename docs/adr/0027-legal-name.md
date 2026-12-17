# 27. Legal name, sealed, for official documents only

Status: accepted. Builds on [ADR 8](0008-private-records-and-live-sessions.md) (sealed
records and keys), [ADR 11](0011-learning-time.md) (certificates of completion) and
[ADR 16](0016-named-credentials-for-trainers.md) (named credentials).

## Context

People use the platform under a display name, often a pseudonym, and the platform shows
nothing else. Official documents are different: a certificate of completion or a
verifiable badge must name the person as their identity papers do, or it proves nothing
to an employer or a funder. Until now the certificate printed the display name, and the
holder typed a name by hand when asking for a verifiable badge.

## Decisions (M58)

- A member may give a **legal name** per organisation (`tenancy.member.legalNameSet`).
  The event is **sealed with the member's key**, like their attendance or learning time:
  the person and the organisation's staff (and the stats viewers of their groups, who
  already read their records) can open it; other members, and anyone reading the log,
  cannot. An empty name forgets it.
- The person writes it on their own page ("Legal name", under the forge). Staff who invite
  members may write it for someone too, for attendees without an account above all: on
  the person's page, or right on a certificate that lacks it.
- A learner's member key is only made when a staff device next opens the app after they
  joined. Until then saving says so plainly, rather than failing with a key error.
- The legal name is **only used on official documents**; the display name stays
  everywhere else (menus, lists, groups, the person's page heading, statistics):
  - certificates of completion print the learner's legal name, and the signatory's, when
    known; signing a certificate records both names in it (`learnerName`,
    `signatoryName`, sealed like the certificate), so a signed certificate keeps the
    names it was issued with even if they change later;
  - a training's certificates page flags learners with no legal name ("No legal name")
    and links to their certificate, where it can be added before signing;
  - the name on a verifiable badge request starts from the legal name when there is one;
    the holder still sees it and can change it before asking, since the badge publishes
    it.

## Consequences

- Certificates signed before M58 show the current legal name if there is one, else the
  display name, as before.
- A device that cannot open the person's key shows the display name on documents: only
  staff sign certificates, and staff devices hold every member key.
