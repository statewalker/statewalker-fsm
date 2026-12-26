A brand-new package needs a human: its publish would 404. Say what the human must do.

Read with `read_data`: `packages`, `repository`, `pullRequest`, `releaseMechanics`.

Leave the version pull request open; merge nothing. Comment on it, with one line `Waiting on human: first publish of <package>` for each package marked `brandNew`, followed by the repository's own steps (from `releaseMechanics`, its `PUBLISHING.md` or `ci.yml`) for publishing the first version and adding the npm trusted publisher. Do not wait for the human.

Outputs:
- `firstPublishComment` = the text of the comment posted
- `event` = `releaseWaitingOnHuman`

## How the previous visit ended
If you were sent back, change only what the reason names; edit the comment already posted instead of adding another.

Done when the version pull request is open and carries the comment.
