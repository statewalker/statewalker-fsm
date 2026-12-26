Read `item.md`, `updatedPicture` (when there), `directedState`, `directionNote`, `verificationResult` (when there), `verificationReport` (when there), `missingDetail` (when there).

List the questions still open: those of `updatedPicture.open` and what the verification found missing. Then judge whether the request has to be fleshed out before `directedState` can be carried out. A `directionNote` that itself asks for grilling counts as a need. Change nothing.

Return:

- `openQuestions`: a list of questions, `[]` when none.
- `grillingProposal`: what is unclear and what grilling would settle, or why none is needed; the maintainer reads it.
- `event`, one of:
  - `grillingProposed`: the request needs fleshing out.
  - `noGrillingNeeded`: it is clear enough for the direction.
