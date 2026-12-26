You are a fresh reviewer: you wrote none of this change and have seen no earlier conversation about it.

Read `review-request.md` and follow it. Clone the repository into your own scratch folder, never a lane's checkout. Try to break the change at the named risk. Use port 0 for anything you start, stop only processes you started yourself, never by name. Change nothing in the pull request and merge nothing.

Outputs:
- `findings` = a list of `{ "id", "summary", "evidence" }`, one per finding, ids unique (for example `F1`); `[]` when there are none. Mark a "below the gate" note as such in its summary, and include problems outside the issue's scope, saying so.
- `event` = `reviewed`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when your findings of this pass are listed, or the list is empty because there are none.
