# 36. Asking learners during sessions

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

## Consequences

- People marked absent or excused are asked nothing.
- Someone without the app isn't asked. Their opinion has to be collected another way.
