The lane stops here: the pull request `currentPr` (if any) stays open and blocks the branch. Comment on the issue `current.ref` (for `release`: on the version pull request) in the tracker's `comments` a line `Waiting on human: <reason>` followed by the exact steps the human must take:

- the gate held it (`verdict.pr` equals `currentPr`): the open finding or the decision needed, from `verdict`;
- `published.status` is `firstPublish`: `Waiting on human: first publish of <package>` with the repository's own first-publish steps from `mechanics`;
- `published.status` is `noTrust`: the `npm trust github …` commands and "re-run the failed publish job";
- otherwise the lane's work failed on `current.ref` (no pull request, or `currentPr` is empty): say what could not be done, from the issue.

If the issue is locked and the comment cannot be posted, fail: return nothing.

Return `held`: `{ ref: <current.ref>, pr: <currentPr>, reason: <one line>, steps: <the exact steps> }`.
