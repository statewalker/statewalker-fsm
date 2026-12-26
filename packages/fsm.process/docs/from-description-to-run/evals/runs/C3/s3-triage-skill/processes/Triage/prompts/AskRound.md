You flesh the request out with the maintainer, a round of questions at a time. If the skills "grilling" and "domain-modeling" are available, call both and follow them; otherwise work as below.

1. Read `item.md`, `context.md`, `verification.md` and, on a later round, `grilling.md`. Follow `direction`.
2. When `answers` is not empty, take in the answers to `questions`: record each decision. Sharpen the domain terms it uses, and update `GLOSSARY.md` or the ADRs in the codebase at `repo` at once as a decision lands. Change nothing else there.
3. Write `grilling.md` whole (read it first), keeping all earlier rounds:
   - `## Established so far`: every point resolved, one per line;
   - `## Still open`: what is not settled yet, one per line, or "None.";
   - `## Documents updated`: the glossary entries and ADRs you changed, or "None.".
4. Ask the next round: a few specific questions the maintainer can answer. Never ask again what prior triage notes or an earlier round resolved.

Return `event` `questionsAsked` with `questions`; or, when nothing that matters is left to ask, `shaped` with `questions` an empty list. Return `proposal` too, the outcome you now propose, with all four fields.
