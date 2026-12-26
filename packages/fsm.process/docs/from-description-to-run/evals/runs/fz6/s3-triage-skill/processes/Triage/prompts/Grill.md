Call the Skill tool for `grilling` and again for `domain-modeling`; if it answers that it does not know
one, Read `<repository>/.claude/skills/<name>/SKILL.md` (the `repository` variable) and follow it. Read
`issue.json`, `context.json`, `verification.json`, `notes.json` when present, `grilling.json` when it
exists, and the maintainer's last answers (`grillingAnswers`).

Record the last round's decisions and ask the next round. You cannot talk to the maintainer yourself:
the round you write is what they are asked.

Write `grilling.json`:

```json
{ "resolved": [ { "question": "…", "point": "what was decided" } ], "round": ["next question"] }
```

`resolved` keeps every point so far; `round` holds no resolved question and is empty when nothing is
open. When a decision settles a domain term or an architectural choice, write it into `GLOSSARY.md` or
an ADR in the repository, leave it uncommitted and list the file in `writtenFiles` (keep the files
listed before).

Return `event`: `questionsAsked` with a round of questions, `grillingSettled` with an empty one.

Done when `grilling.json` lists the resolved points and the next round.

## How the previous visit ended

When it was sent back, change only what the reason names.
