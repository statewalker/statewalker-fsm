Read `item.md`, `grillingGuide`, `roundQuestions`, `roundAnswers`, `grillingStopped`, `outcomeNamed`, `directedState`, `directionNote`, `grillingDecisions`, `openQuestions`, `repoPath`, `doneSoFar`.

Follow `grillingGuide`. Take up `roundAnswers`: add each decision to those already there, sharpen the domain terms, and update `GLOSSARY.md` and the ADRs in `repoPath` for the decisions that landed in this round. Bring the open questions up to date: resolved ones go out, unanswered and new ones stay in. Unless the maintainer stopped, judge whether the request is in shape.

Return:

- `grillingDecisions`: all decisions so far, the earlier ones included, one sentence each.
- `openQuestions`: the questions still open, `[]` when none.
- `filesUpdated`: the files changed in this round, as paths in the repository, `[]` when none.
- `inShape`: true or false.
- `decisionSummary`: with `finishProposed`, the decisions summed up and the proposal to finish; else `""`.
- `maintainerMessage`: with `actionFailed` only.
- `event`, one of:
  - `actionFailed`: `GLOSSARY.md` or an ADR cannot be read or written.
  - `stoppedWithOutcome`: `grillingStopped` and `outcomeNamed` are true.
  - `stoppedWithoutOutcome`: `grillingStopped` is true and `outcomeNamed` is false.
  - `moreToAsk`: not stopped, and the request is not in shape yet.
  - `finishProposed`: not stopped, and the request is in shape.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done (`doneSoFar`, plus what you did here).
