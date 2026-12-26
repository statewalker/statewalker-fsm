Grill the request in `item.md` into shape with the maintainer, one round of questions a visit. Call the Skill tool twice, for "grilling" and for "domain-modeling", and follow them; when a skill is not available, work without it by what this prompt says.

Read `context.md`, `verification.md`, the maintainer's `note` and `grillLog`, the rounds answered so far. Read `grilling.md` when it is there. Never ask what these already resolve.

1. Work the last answers in. As each decision lands, sharpen the domain terms and update `GLOSSARY.md` and the ADRs of the checkout at `codebase` at once, following their present form (read a file before changing it). Change nothing else in the checkout.
2. Write `grilling.md`, complete each time:
   - `## Established so far`: every decision and fact resolved, one per line;
   - `## Still open`: what is not settled ("nothing" when all is);
   - `## Documents changed`: each glossary term and ADR you changed, with its path ("none" when none).
3. When something still has to be decided before the work could be handed on, return `nextQuestions`, the next round: a few specific questions that depend on nothing still unanswered, each a string of one line, and `event`: `asked`. When nothing is left, return `event`: `shaped`.
