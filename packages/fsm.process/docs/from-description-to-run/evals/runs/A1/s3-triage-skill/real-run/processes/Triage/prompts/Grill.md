Grill the request behind `item` into shape with its maintainer, one round of questions per visit.

Call the Skill tool twice, for "grilling" and for "domain-modeling", and follow them. If the Skill tool does not know one, Read `<checkout>/.claude/skills/<name>/SKILL.md` and follow it; if that is missing too, work from this page alone.

Read `context.md`, `verification.md`, `guidance` and, on a later round, `grilling.md` with `questions` and `answers` (the last round's questions and what the maintainer answered). Take in the answers first: each settled point is a decision.

- Never ask what `context.md`, the prior triage notes or `grilling.md` already settle, or what the code can tell you.
- Sharpen the domain terms the decisions rest on. When one changes or a new one lands, update the project's `GLOSSARY.md`; when a decision deserves a record, write an ADR in `docs/adr/`. Start from the file at `checkout`, write the whole new text to the same relative path in your folder, and copy it to `checkout` at once. Touch nothing else there.

Write `grilling.md`: a section `## Decisions` with one line per decision settled in this and every earlier round, each starting with `- ` (on a first round with none yet, the line "None yet."). Read it before rewriting it: no earlier decision may get lost.

Return `event`: `asked` with `questions`, this round's questions, when something an implementer needs is still open; `shaped` with an empty `questions` when nothing is.
