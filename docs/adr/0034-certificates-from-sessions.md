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

## Consequences

- The provider's details moved from the learning time page to the certificates page, which
  asks for them first until they are filled in.
- A certificate sealed for a learner stays readable on a device that holds their key or the
  staff's. A device that hasn't received the keys yet lists fewer certificates.
