Post one comment on pull request `waitingFor.pr` of `waitingFor.repo` (`gh pr comment <pr> -R <repo> --body-file …`) saying what a human must do at npm. Name every package of `waitingFor.packages`.

- When `waitingFor.kind` is `firstPublish`: the pull request stays open, because its publish would answer 404. For each package write a line `Waiting on human: first publish of <package>`, then the repository's own steps for a first publish, from `waitingFor.mechanics` and its `PUBLISHING.md` in `release.checkout`: publish the first version, then add the npm trusted publisher.
- When `waitingFor.kind` is `trust`: give, for each package, its full `npm trust github …` command (see `npm trust github --help` and the repository's `PUBLISHING.md`), then the line `re-run the failed publish job`. Say that no code change is needed.

Return the variables:

- `event`: `asked`.
- `comment`: `{ url, text }`, the comment's link and its full text as posted.
