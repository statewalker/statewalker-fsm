The release of `repository` waits on a human. Leave its version pull request (`handback.pullRequest`) as it is and post one comment on it (`gh pr comment <n> -R <repository>`); when `handback.pullRequest` is 0, comment on the repository's newest open release issue, else open one titled `Waiting on human: release of <repository>`.

The text starts with `Waiting on human: ` and is, by `waitKind`:

- `firstPublish`: `Waiting on human: first publish of <package>`, then the repository's own steps from `waitSteps` and `mechanics`, numbered: publish the first version, add its npm trusted publisher, then merge this pull request. Say that merging it earlier would fail with a 404.
- `trustedPublisher`: the reason, the `npm trust github …` command of each package (complete those in `waitSteps` with the workflow file `mechanics` names), then "re-run the failed publish job". Say that no code change is needed.
- `lowerLayer`: the version it needs and the release to finish first.
- any other: `waitReason`, then the steps of `waitSteps`, numbered.

Return `commentText`, the text as posted, and `commentLink`. When you are sent back, edit that comment; never post a second one.
