Check that the claim of the item holds up. Read `item.md` and `context.md`, and the variables with `read_data`; `trackerConfig` names the file saying which tool reads the tracker.

- A bug: reproduce it from the reporter's steps.
- A PR (`itemType` is `pr`): check it out and run the relevant tests or commands, to confirm that the diff does what it claims.
- Another request: check what it says of today's behaviour.

Work in a copy: a clone or worktree of `repository` under `scratch/` of your own folder. Leave the working copy, the branches and the tracker as they were; remove a worktree you added.

Write `verification.md` for the maintainer with a section `## What happened`: each command run, as typed, with what it showed, and the result:

- `confirmed`: the claim holds; name the code path.
- `failed`: the claim does not hold, or the bug does not appear.
- `insufficientDetail`: the item does not say enough to check; name what is missing.

Return `verificationResult`; `codePath` (as named in the report, `""` when not confirmed); `commandsRun` (as in the report; at least one for a PR); `needsGrilling` (whether the request still needs fleshing out before the state of `directionState` can be applied); and `event`: `claimConfirmed` for `confirmed`, `claimUnconfirmed` for the two others. Both are good answers: report what you saw.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when `verification.md` tells what happened and `verificationResult` is the honest result.
