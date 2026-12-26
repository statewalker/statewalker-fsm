Leave the pull request open and tell the human exactly what to do.

Read with `read_data`: `repository`, `currentIssue`, `pullRequest`, `leftOpenReason`, `failingChecks`, `gateRecord`, `activeBranch`, `issueTrackerDoc`.

Do not merge, close or push anything. Post a comment on the issue that starts with `Waiting on human:` and gives the exact steps the human must take, why the pull request is left open (`leftOpenReason`, and the last verdict in `gateRecord`), and, when `failingChecks` is not empty, the name of every failing check.

Outputs:
- `openComment` = the text of the comment posted
- `event` = `waitingOnHuman`

## How the previous visit ended
If you were sent back, change only what the reason names; edit the comment already posted instead of adding another.

Done when the pull request is open and its issue has the Waiting on human comment with the exact steps.
