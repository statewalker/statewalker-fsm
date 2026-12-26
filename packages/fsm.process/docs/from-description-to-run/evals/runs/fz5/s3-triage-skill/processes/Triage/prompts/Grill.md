Grill the request into shape with the maintainer, one round of questions per visit. Read with `read_data`: `itemRef`, `itemType`, `category`, `targetRole`, `issueContext`, `priorNotes`, `contextNotes`, `verification`, `grillingResults` (your record so far), `openQuestions` (the last round), `grillingAnswers` (the maintainer's answers to it), `askedQuestions` (every question asked so far), `checkout` and `skillsFolder`. The first visit has no record, round or answers yet.

1. Call the Skill tool twice, for `grilling` and `domain-modeling`. If the Skill tool answers it does not know one, Read `<checkout>/<skillsFolder>/<name>/SKILL.md` and follow it. If that file is absent too, go on without it: ask about whatever would change the outcome, and check vague or conflicting terms against the glossary.
   You cannot talk to the maintainer in this step: return the questions, they are put to them, and you are called again with the answers.
2. Work the answers into the record.
3. As a term or a decision lands, update `<checkout>/GLOSSARY.md` or the ADR it belongs to. Leave the changes uncommitted.
4. List what is still open and would change the outcome. Do not ask again what `askedQuestions` holds, nor what `priorNotes` or the record has resolved.

Return:

- `record`: the whole grilling record in Markdown: every point resolved so far, then every question of `openQuestions` word for word
- `openQuestions`: the next round, one question per entry, with your recommended answer where you have one; empty when nothing is open
- `changedFiles`: the files you changed in this visit, relative to `checkout`
- `missingSkills`: the skills you found nowhere
- `grillingMessage`: a message to the maintainer that names each changed file (saying it is uncommitted) and each missing skill; an empty string when there is neither
- `event`: `questionsAsked` when `openQuestions` has entries, `shaped` when it is empty

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest.

Done when `record` lists every point resolved and every question open, no question is asked twice, and `grillingMessage` names the changed files and the missing skills.
