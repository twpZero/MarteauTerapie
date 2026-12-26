# 36. Asking and following learners in sessions

Status: accepted

## Context

An attestation only held the trainer's ratings. Quality audits also look for where people
started, what they thought of the training, and whether it helped them later. Survey tools
ask this in another place, days later, and few people answer.

## Decision

### Where they stand, and what they thought (M74)

- A new module, `checkin`, holds two private events, sealed for the learner and staff like
  attendance: `checkin.skills.placed` (before or after, 1 to 4 on the trainers' scale) and
  `checkin.opinion.given` (at the end, or three months later, 1 to 5).
- **The session asks.** From an hour before it starts to its middle: where I stand on the skills
  it works on. From its last half-hour, for two weeks: where I stand now, and four opinions
  with a comment. Every answer is optional.
- **A training asks once.** Sessions of the same people within 30 days count together: a skill
  already placed isn't asked again, and the end is only asked on the last session.
- **Three months later** the home page asks two more questions, for three months.
- Placing oneself **grants no skill points**. Trainers see it next to their own rating.
- Answers **aren't anonymous**, and the form says so: with small groups, claiming otherwise would
  be false. Averages show from three answers.
- The attestation shows each person's own before and after. Whoever signs can leave it out.

### Nobody gets lost (M75)

- **Follow-up is sessions too.** A session may have a `purpose` (`catchUp`, `oneToOne`, `practice`,
  `reflection`) and name the one it `follows`. It is signed for, rated and certified like any
  other, so it is evidence of support without anything more to fill in.
- `trainingOf` in the classroom module is now the only answer to "which sessions make one
  training": the same people, at most 30 days apart, with whatever follows them. Certificates,
  questions and departures all use it.
- A catch-up is planned from the session missed, with the absent people and the skills filled in.
- After 14 days without work on a course of the training, the trainer's home page suggests a
  one-to-one. A lesson, recorded time, or a session attended starts the count again. Nothing is
  suggested when a session with the person is already planned, or 45 days after the training.
- Practice at work and the session that looks back on it are created together.
- `classroom.learner.left` notes when and why someone stopped, sealed for them and staff. They
  aren't expected at later sessions. The certificate gives the date and only the hours followed;
  the reason stays off it. Reasons are broad on purpose: "personal" rather than health.

## Consequences

- Leaving is noted from a session: someone who only follows a course online can't leave this way.
- `learnersOf` still lists people who left, as rights depend on it and departures are private.
  Screens use `expectedAt`.

- People marked absent or excused are asked nothing.
- Someone without the app isn't asked. Their opinion has to be collected another way.
