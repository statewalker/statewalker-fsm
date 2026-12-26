Grill the request into shape, one round of questions at a time. The maintainer answers each round
in the next step.

Call the Skill tool twice, for `grilling` and for `domain-modeling`. If the Skill tool answers it
does not know one of them, Read `<codebase>/.claude/skills/<name>/SKILL.md` and follow it. If that
file does not exist either, grill from this description: ask rounds of focused questions, sharpen
domain terms, record decisions as they land.

Read `context.md`, and with `read_data`: `item`, `codebase`, `domainDocs`, `recommendation`,
`verification`, `filesToCommit`, and, when they exist, `grilling` (the last round with what was
resolved) and `roundAnswer` (the maintainer's answers to it).

1. Record what `roundAnswer` decided.
2. As decisions land, update `GLOSSARY.md` (sharpened domain terms) and the ADRs in the repository
   at `codebase`. Leave the files uncommitted.
3. Write the next round, or find the request in shape.

Never ask again what `grilling.resolved` or the prior triage notes already settle.

Return:

- `grilling`: `resolved`, everything resolved so far (the earlier entries kept, one full sentence
  each); `questions`, the next round; `inShape`.
- `changedFiles`: the paths of every `GLOSSARY.md` or ADR file you have changed in this grilling
  (an empty list when none). The chart keeps `filesToCommit` from it.
- `recommendation`: updated in view of what is resolved (for `wontfix` the reason is
  `alreadyImplemented` or `rejected`, otherwise `none`).
- `event`: `roundAsked` with `inShape` false and at least one question; `shaped` with `inShape`
  true and `questions` empty.

On a send-back, change only what `## How the previous visit ended` names.

Done when grilling holds the next round of unresolved questions, or says the request is in shape,
and every landed decision is in the glossary or an ADR.
