Wait until every check run on the pull request's head has a conclusion.

Read with `read_data`: `repository`, `pullRequest`, `headSha`.

Use a background bash until-loop on the check runs of `headSha`, with a long timeout (a foreground poller hits the 10-minute limit). Wait until the check runs have appeared and all have concluded. Do not re-run anything, push anything or fix anything here.

Outputs:
- `checkedHead` = the head SHA you read the checks of (`headSha`)
- `checkRuns` = every check run on it, as `{ "name", "conclusion" }`
- `event` = `handedBack` when every conclusion is success, neutral or skipped, else `checksFailed`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when every check run on the head SHA has a conclusion.
