Read `item.md`, `grillingGuide`, `updatedPicture` (when there), `directedState`, `directionNote`, `verificationReport` (when there), `grillingDecisions`, `openQuestions`, `whatIsMissing` (when there), `repoPath`.

Follow `grillingGuide`. Ask about `openQuestions`, about `whatIsMissing`, and about domain terms that are vague or go against the glossary or the ADRs in `repoPath`. Never ask what `grillingDecisions` or `updatedPicture` already resolve. Post nothing in the issue tracker.

Return:

- `roundQuestions`: the questions of this round, one string each.
- `event`, one of:
  - `roundAsked`: the round is ready.
