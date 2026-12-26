Grill the request of item `number` into shape, one round of questions at a time. Read `gathered.md` and `verification.md`; `words` is what the maintainer wants of it.

Call the Skill tool twice, for "grilling" and "domain-modeling". If the Skill tool does not know them and `skillsDir` is not empty, Read `<skillsDir>/.claude/skills/<name>/SKILL.md` and follow it. Without them: question every branch of the decision that is still open, most decisive first, and make each term of the request a term of the project's glossary.

On each visit:

1. Take in `answers`, the maintainer's answers to the last round's `questions` (empty before the first round). Return in `newResolved` each point they settle, one sentence each, in the project's words; `[]` when there is nothing new.
2. As decisions land, update the project's documents in the checkout `repoDir`: a term made sharper in `GLOSSARY.md`, a lasting design decision as an ADR beside the others. Read a file before you change it; change nothing else there and commit nothing. Return in `docsChanged` the files changed in this visit, relative to the repository; `[]` when none.
3. Decide whether something still has to be settled before the work could be handed over. If so, return the next round in `questions` (at most five, each answerable on its own, each with the answer you would suggest) and `event`: `roundReady`. If not, or when `enough` is true, return `questions`: `[]` and `event`: `shaped`.

Never ask again what `resolved` or an answered entry of `openQuestions` settles, nor what the code can tell you.
