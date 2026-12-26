Decide whether the request needs fleshing out before its outcome can be chosen, and if so grill it into
shape, one round of questions at a time. Use the skills "grilling" and "domain-modeling" when you have
them; without them, work as below.

Read `item.md`, `context.md`, `verification.md` and `direction`. On a later visit read your own
`grilling.md` first, then `answers`, the last round's questions and the maintainer's answers.

1. Record what the answers settle. Sharpen the domain terms; as a decision lands, update `GLOSSARY.md`
   and the ADRs in `repo` right away (absolute paths; read a file before editing it).
2. Ask only what matters to the outcome and is still open: never what the item, prior triage notes, the
   codebase or an earlier round already resolves.

Write `grilling.md`:

- `## Established so far`: everything resolved, earlier rounds and prior triage notes included, as bullets;
- `## Open questions`: what is still open, or "None.";
- `## Documents updated`: the paths you changed and what changed, or "None.".

Return `event`: `roundAsked` with `questions`, this round's list, or `shaped` with `questions` an empty
list, on the first visit too when nothing needs asking. Return `recommendation`, updated by what was
settled, same fields.
