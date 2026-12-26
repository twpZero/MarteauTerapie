# 34. Certificates found in one place, drawn from sessions

Status: accepted. Builds on [ADR 11](0011-learning-time.md) and
[ADR 27](0027-legal-name.md).

## Context

Certifying a training had three separate entries (a course, a path, a group's sessions), at
the bottom of the learning time page. Once signed, a certificate could only be found on the
page of its learner: no search, no way to print a class together, and no way to withdraw one
signed by mistake. Employers in France increasingly pay first and claim the money back, so
they ask for their certificates quickly and often long after the training.

## Decisions

### One place to find them (M69)

- **Certificates** is a tab of its own: under Teach for those who follow learners, under Me
  for a learner, who sees only their own. It lists every certificate by training, and one
  search covers names, trainings, references and employers.
- The list follows the statistics scope. Whoever sees the whole organisation also finds the
  certificates of people who have left.
- Certificates signed together share a `batch`, so they are listed and printed together,
  one page each. Older ones are grouped by training and day of signature.
- The reference (`MT-7K3F-9Q2C`) comes from the end of the event's id. A running number is
  not possible: two devices signing offline would hand out the same one.
- Withdrawing one takes a reason (`timekeeping.certificate.revoked`, sealed like the
  certificate). It stays in the list and prints as cancelled. Correcting one signs a new
  certificate that `replaces` the first. The log is never rewritten, and copies already
  sent can't be called back: the interface says so.
- A certificate now keeps everything it prints: the title and the provider's details as
  well as the names. Changing the signatory no longer changes older certificates.
- The nature of the action follows the ministry's model (training, skills assessment,
  validation of experience, apprenticeship, counted in months), with its sentence on
  European funds.

### One way to draw them up (M70)

- A training is **any sessions and any courses**. A path, a group or a single course only
  fills these two lists in, so every format goes through the same screen: a class, three
  days, a call, a one-to-one, a self-paced course, or a mix.
- It starts from the session's wrap-up. The other sessions held for the same people, less
  than 30 days apart and not certified yet, come ticked with their courses. Nobody is picked:
  the people are those of the sessions, and their hours, dates and modality come from the
  records. Someone with no hours is shown with the reason.
- **Ready to certify** lists finished trainings of the last 60 days. It is worked out from
  the sessions, paths and courses, not stored: there is no training record to keep up to date.
- The same hours are not certified twice. A session already on a certificate marks the person
  as certified, and self-paced work up to an earlier certificate's last day is left out.
  Correcting a certificate sets it aside first.
- A session of a course counts as a session; the course only adds the self-paced work.
- The employer starts from the person's last certificate, then the organisation's name.
- A session can invite people by name (`learners`), without a group made for the occasion.
- Certificates keep `sessions` and `courses`. Older ones name a course, a path or a group:
  they still print, and count when looking for hours already certified.

### Trainers prepare, owners and admins sign (M71)

- Whoever runs sessions gets the same screen, with **Send for signature** instead of Sign.
  A request says what to count and for whom (sessions, courses, people and employers), not
  the hours: they are worked out again when signing, so a late change to the register counts.
- It is sealed with the staff key, as it holds names and employers. Learners don't see it.
- An owner or admin finds it under **Needs you** and on the certificates page, signs all of it
  at once, or sends it back with a note. The trainer corrects and sends it again, or
  withdraws it.
- A request has no "done" event. It is over once everyone in it is certified, so signing that
  stops half way (a closed tab, a missing key) leaves the others to sign.
- What waits for a signature is no longer offered under Ready to certify.

### An attestation with the results (M72)

- Each certificate now comes with an **end-of-training attestation**, signed in the same
  event. It lists the objectives (the skills its sessions and courses aim at), the latest
  level a trainer observed for each, the rubrics filled in, and the exercises passed.
- Nothing is typed for it. A skill nobody rated says "Not assessed", and a training without
  any assessment says so plainly rather than leaving a blank.
- The results are frozen when signing, words included: renaming a skill or rating again later
  doesn't change a signed document. To change one, correct the certificate.
- The two documents stay separate because they don't have the same readers: hours go to the
  employer and funder, results to the person. Either prints alone.
- Certificates signed before have no attestation. Correcting one adds it.
- Sources disagree on whether this attestation is still mandatory in France since the
  certificate of completion exists. The app offers it without claiming it is required.

## Consequences

- The three former screens (a course, a path, a group) are gone. Their addresses lead to the
  new one.
- A learner no longer sees a draft of their own certificate, only signed ones.

- The provider's details moved from the learning time page to the certificates page, which
  asks for them first until they are filled in.
- A certificate sealed for a learner stays readable on a device that holds their key or the
  staff's. A device that hasn't received the keys yet lists fewer certificates.
