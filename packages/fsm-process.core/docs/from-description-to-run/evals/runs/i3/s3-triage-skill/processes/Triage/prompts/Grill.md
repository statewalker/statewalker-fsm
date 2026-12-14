Use the Skill tool twice, for "grilling" and "domain-modeling" (when they are not available, grill as
they would: one round of sharp, specific questions at a time, naming domain terms precisely).

`grillAnswers` holds the maintainer's answers so far. When they settle what the request means, who it
serves, its scope and its acceptance criteria, the request is shaped: write no more questions.
Otherwise write this round's questions (at most five) to `questions.md`.

Record each domain term or decision that landed in `decisions.md` (and, when `repo` is given, update
its `GLOSSARY.md` or ADRs inline). Return `grilled` = `{ turn: <grillTurn>, shaped: true|false }`.
