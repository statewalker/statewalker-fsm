Grill the request of the item `itemRef` into shape, one round of questions per visit. The maintainer
answers each round; `grillLog` holds the answered rounds (none on the first visit). Read
`assessment`, `verification`, `directedCategory`, `directedState`, `directedReason`, `established`,
`openQuestions` and the project at `repoDir`.

Call the Skill tool for "grilling" and again for "domain-modeling", and follow them. Where a skill
is unavailable: ask about what is still vague, contradictory or undecided in the request, a few
related questions per round, each with your recommended answer; sharpen domain terms against
`GLOSSARY.md` and respect the ADRs of the area.

First record the latest answers: add what they resolved to `established`, and update
`<repoDir>/GLOSSARY.md` and the ADRs under `repoDir` as decisions land (read a file before rewriting
it). Never ask again what is already established. Post nothing on the tracker.

Return:
- `event`: `asked` when another round is needed, `shaped` when the request is fleshed out.
- `roundQuestions`: for `asked`, this round's questions, one per entry.
- `established`: the whole list, everything resolved so far (earlier entries kept).
- `openQuestions`: the whole list of specific, actionable questions still open for the reporter,
  including unanswered ones of this round that only the reporter can answer.
- `docsUpdated`: every glossary or ADR file changed during this grilling.
- `suggestedState` and `suggestedReason`: for `shaped`, the state role the request is ready for and
  why; for `ready-for-human`, why the work cannot be delegated.
