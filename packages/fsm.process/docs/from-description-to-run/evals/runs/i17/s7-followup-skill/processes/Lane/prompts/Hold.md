Read the variables `repo`, `holdWhat` (an issue reference, or "the version pull request") and `holdSteps` with `read_data`. Pass `-R <repo>` to every `gh` command.

Leave the pull request open. Comment on `holdWhat` (the issue; for the version pull request, the pull request itself) one comment starting `Waiting on human:` followed by `holdSteps`, the exact steps the human must take.

Return the variable `hold`: `{ "ref": "<what you commented on>", "commentId": "<the comment's id or URL>", "prOpen": true|false }`, as GitHub shows it. If you are sent back to re-read, read the reference and correct the record only; comment nothing twice.
