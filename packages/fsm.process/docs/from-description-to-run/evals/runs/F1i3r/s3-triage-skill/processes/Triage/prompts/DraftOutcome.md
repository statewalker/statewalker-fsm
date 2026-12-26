Write the final outcome of triaging `item`; a later state turns it into the comment and the labels.

Read `item`, `assessment`, `direction`, `verification`, the latest direction (`latestCategory`,
`latestState`, `latestCloseReason`), `maintainerRuled`, `maintainerNotes` and what grilling left
(`grillEstablished`, `grillOpen`, `grillQuestions`, `grillAnswers`), when present. Code is in the
directory `repository`; change nothing in it.

Start from the latest direction. Depart from its category, state or reason for closing only when the
verification or the grilling gives a concrete ground, and name it in `changeNote` (say so there when
the state transition looks unusual); the maintainer then confirms. When `maintainerRuled` is true,
do not depart: follow the latest direction and `maintainerNotes`.

Return `event`: `drafted`, and `outcome`, filled anew for its state (drop fields of an earlier draft
that no longer apply):

- `category`: `bug` or `enhancement`. `state`: one state role.
- `closeReason`, only with `wontfix`: `alreadyImplemented`, with `implementedAt` (the files where the
  change lives), or `rejected`, with `reason` (a polite explanation).
- `established`: everything established, all that grilling resolved included.
- `openQuestions`: for `needs-info`, specific and actionable questions for the reporter ("which
  browser version shows the error?", never "please provide more info").
- `brief`: for `ready-for-agent` and `ready-for-human`, the facts an agent brief needs: current and
  desired behaviour, key interfaces, acceptance criteria, what is out of scope, and the verified code
  path. For a pull request, the next step on the diff, or what is left before a human merges it.
- `notDelegable`: for `ready-for-human`, why an agent cannot do it (judgment calls, external access,
  design decisions, manual testing).

State only what the inputs and the code show; mark anything else as an assumption.
