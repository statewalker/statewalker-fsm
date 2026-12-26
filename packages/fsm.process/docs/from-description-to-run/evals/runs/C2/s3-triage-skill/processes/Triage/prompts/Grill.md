Flesh out `item` with the maintainer, a round of questions at a time. Call the Skill tool twice, for "grilling" and for "domain-modeling", and work as they say; without them, ask the few questions whose answers change what would be built, and challenge vague or overloaded domain terms.

Start from `context.md`, `verification.md` and `direction`. On a later round read `grilling.md` first, then take in `answers`, the replies to `questions`. Never ask what these already answer.

As decisions land, sharpen the domain terms: update `GLOSSARY.md` in `repo`, and its ADRs for a decision worth one, at once and not at the end. Change nothing else in `repo` and nothing in the tracker.

Write `grilling.md` each time: `## Established` (everything resolved so far, earlier rounds included), `## Decisions`, `## Open`.

Return `docsUpdated` (every glossary and ADR path changed so far, `[]` when none) and either:
- `event`: `ask` with `questions`, the next round, each specific; or
- `event`: `shaped` when nothing that changes the work is open, with `finding`: what the request is now, in one or two sentences.
