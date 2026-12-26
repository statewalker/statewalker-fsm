Read `item.md`, `directedState`, `category`, `wontfixReason`, `directionNote`, `verificationResult` (when there), `verificationReport` (when there), `grillingDecisions`, `openQuestions`, `updatedPicture` (when there).

Compare what is known now with what the maintainer knew at their last direction. The picture has changed only when something they have not yet decided on speaks against `directedState`, `category` or `wontfixReason`. A confirmed claim does not change it, nor does a failed or insufficient verification after which the maintainer chose to go on. Change nothing.

Return:

- `whatChanged`: what changed and which outcome you recommend now and why, for the maintainer; `""` when nothing did.
- `recommendedOutcome`: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`; `""` when nothing changed.
- `event`, one of:
  - `pictureChanged`: the picture has changed.
  - `pictureUnchanged`: it has not; the last direction stands.
