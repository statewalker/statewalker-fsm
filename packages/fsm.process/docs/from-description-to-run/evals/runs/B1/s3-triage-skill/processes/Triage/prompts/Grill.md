Grill the request of `item.md` into shape with the maintainer, one round of questions at a time.

Call the Skill tool twice, for "grilling" and for "domain-modeling", and follow them; where they ask the maintainer a question, return it in `questions` instead. Without these skills: look for what the request leaves open (scope, edge cases, behaviour the codebase contradicts, words used loosely), and ask what the codebase cannot answer.

Each visit:

1. Read `item.md`, `assessment.md`, `verification.md`, `guidance` and, when it is there, `decisions.md`. `answers` holds the maintainer's answers to `questions`, the last round; it is empty when a grilling starts.
2. Write `decisions.md` anew: one bullet per point settled, by the item's earlier notes, by the checks or by an answer. Drop no point settled before.
3. When an answer settles a domain term or a design decision, update `GLOSSARY.md` or the ADRs in the checkout at `codebase` now, not at the end. Return `docsUpdated`: every such file you updated so far, by its path in the codebase, `[]` when none.
4. When points stay open, return `event`: `asked`, and `questions`: this round's questions, numbered, one per entry, each specific and answerable. Never ask what is settled in `decisions.md`, `assessment.md` or the item.
5. When nothing stays open, return `event`: `shaped`, `recommendedGrill`: `false`, and `recommendedState`: the outcome the settled request calls for (one of the outcomes `target` can hold).
