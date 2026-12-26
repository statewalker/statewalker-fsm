The release of `current` is not confirmed, for the reason `holdKind` with the evidence `holdWhy`. Post one
comment on `current.pullRequest` holding the evidence and the exact next step. Do not merge, close or
change anything else. If such a comment is already there, update it instead of adding a second one.

By `holdKind`:

- `gate`: start with `Waiting on human:`; the next step is `current.humanSteps`.
- `firstPublish`: start with `Waiting on human: first publish of <package>`; the next step is the
  repository's own first-publish steps (`repositories`), including adding the npm trusted publisher.
  The pull request stays open, because its publish would 404.
- `publisherMissing`: start with `Waiting on human:`; the next step gives the `npm trust github …` command
  for each package and says to "re-run the failed publish job". No code change is needed. The job also
  holds back the package's dependents.
- `mergeRefused`, `unconfirmed`: start with `Waiting on human:`; the next step says what the human must
  do, from the evidence.
- `held`: start with `Held:`; the next step names the release to confirm first.

Return:

- `event`: `commented`.
- `comment`: the comment's full text.
- `commentUrl`: its URL.
- `nextStep`: the next step, copied verbatim from the comment.
