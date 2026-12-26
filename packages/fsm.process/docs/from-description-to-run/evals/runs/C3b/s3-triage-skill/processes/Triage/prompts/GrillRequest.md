Grill the request of `item.md` into shape, one round of questions per visit. Use the skills "grilling" and "domain-modeling" (the Skill tool, once each); without them, do it as follows: ask about what an implementer would have to guess (behaviour at the edges, scope, how to tell it is done), and make every domain term mean one thing.

Read `context.md`, `verification.md` and, when it exists, `grilling.md`. On a later visit `questions` is the last round and `answers` the maintainer's answers:

1. Record in `grilling.md` what the answers resolve. Keep everything earlier rounds resolved.
2. As decisions land, update `GLOSSARY.md` and the ADRs in `repository`, sharpening the terms.
3. Decide how the round ends, as `event`:
   - `questionsAsked`: more is needed. Return `questions`: this round's questions, one numbered line each. Never ask what is resolved in `context.md` or `grilling.md`.
   - `shaped`: the request is specified well enough for its outcome.
   - `reporterNeeded`: what is missing can only come from the reporter. `proposedRole` is then `needs-info`.

`grilling.md` has the headings `## Resolved`, `## Glossary and ADR changes` (each file changed and how, or "None.") and `## Still open` (or "Nothing.").

Return on every round `proposedRole` and `proposedReason` (`implemented` or `rejected` for `wontfix`, else `none`), the outcome the item is fit for if the grilling stopped now, and `proposedWhy`, why.
