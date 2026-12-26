npm still does not serve some new versions. Tell the human.

Read with `read_data`: `missingVersions`, `repository`, `pullRequest`.

Comment on the version pull request, starting with `Waiting on human:`, naming every entry of `missingVersions` exactly as written (`name@version`) and what to check.

Outputs:
- `missingComment` = the text of the comment posted
- `event` = `releaseWaitingOnHuman`

## How the previous visit ended
If you were sent back, change only what the reason names; edit the comment already posted instead of adding another.

Done when the comment names every missing version.
