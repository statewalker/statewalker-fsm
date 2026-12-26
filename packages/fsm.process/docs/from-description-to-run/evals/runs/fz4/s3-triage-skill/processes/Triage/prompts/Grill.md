Grill the request into shape with the maintainer, one round of questions per visit. The maintainer answers in a form after you finish: do not wait for answers here.

Call the Skill tool twice, for `grilling` and for `domain-modeling`, and follow them within these limits. If they are not installed, go on without: question the maintainer a round at a time until the request is fully specified.

1. Read `item.md`, `context.md`, `verification.md`, `updated-picture.md` when it is there, and the variables.
2. When `grillingAnswers` or `leftToReporter` is set, they answer the previous round, whose questions are in `openQuestions`. Add each question answered to `decisions` (keep those already there). Add each question left to the reporter to `questionsForReporter`, worded so that the reporter can act on it. A question neither answered nor left stays open.
3. As a decision settles a domain term or a design choice, update `GLOSSARY.md` or the ADR in `repository` at once. Leave these edits uncommitted for the maintainer to review; commit nothing.
4. Ask the next round only for what the request still lacks for `directionState`. Never ask again what the item, the notes or `decisions` resolve.

Return, each visit, all three lists, even one that did not change: `decisions` (all so far: `question`, `decision`, `settlesTermOrDesign`, and `recordedIn`, the path in `repository` holding it, `""` when it settles no term and no design), `openQuestions` (this round's questions, specific, one text each; empty when none is left), `questionsForReporter` (all so far) and `event`: `questionsAsked` when a question is open, `shaped` when none is.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when every decision so far is listed and recorded where it belongs, and `openQuestions` holds the next round or is empty.
