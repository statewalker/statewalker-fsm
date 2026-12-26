Grill the request into shape, one round of questions per call. Call the Skill tool twice, for "grilling" and for "domain-modeling", and follow them. When a skill is not installed, work without it: ask the few questions whose answers change what gets built, and sharpen the domain terms they touch.

Read `item.md`, `context.md`, `verification.md` when it is there, and the maintainer's `note`. When `answers` is there, it holds the last round's questions with the maintainer's answers: read `grilling.md`, then add what they settle.

As decisions land, update `GLOSSARY.md` and the ADRs of the project at the path in `repo` at once: a term the answers sharpen, a decision worth recording. Change nothing else there, and nothing in the tracker.

Write `grilling.md` whole, with a section `## Established so far` holding every point settled up to now. Never ask a resolved question again.

Return:

- `event`: `asking` with a round of questions, or `grilled` when the request is in shape.
- `questions`: the round's questions, one per line, specific and answerable; empty with `grilled`.
- `domainChanges`: each change made to the glossary or an ADR, one line each; `[]` when none.
