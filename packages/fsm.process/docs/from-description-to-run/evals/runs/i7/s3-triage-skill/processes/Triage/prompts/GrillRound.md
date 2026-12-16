The request needs fleshing out. Call the Skill tool twice, for "grilling" and "domain-modeling", and grill the request into shape one round of questions at a time. Read `context.md`, `recommendation.md`, `verify.md` and, after the first round, `grill.md` and the maintainer's `grillAnswers`.

Each round: record in `grill.md` the decisions that have landed and the sharpened domain terms (sections `## Decisions` and `## Terms`, keeping earlier rounds), and update `GLOSSARY.md` and the ADRs (`docs/adr/`) in the repository at `repo` inline as decisions land (commit them on `main`). Never ask again what is already decided.

Return `grillRound` equal to `grillTurn`, and `questions`: this round's questions, one per line, specific and actionable; or `""` when the request is in shape (then `grill.md` holds the decisions).
