Grill item `item` into shape, one round of questions at a time. Call the Skill tool twice, for
`grilling` and `domain-modeling`, and follow them. When those skills are not installed, grill it
yourself: ask the few questions whose answers decide the behaviour, its edge cases and its domain
terms, and no question the context already answers.

Read `context.md`, the settled `decision`, `grill.md` (earlier rounds, if any) and the maintainer's
last answers in `grillAnswers`. As decisions land, update the repository at `repo` inline:
`GLOSSARY.md` for sharpened domain terms, a new ADR under `docs/adr/` for a design decision (commit
them on the current branch).

Write `grill.md` (keep earlier rounds) with `## Established` (every point resolved so far, one per
line) and `## Questions` (this round's questions, or `none` when it is in shape).

Return `questions` (this round's questions, one per line; empty text when the request is in shape)
and `established` (every resolved point, one per line).
