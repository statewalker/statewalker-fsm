Pull request `pr` of `repo` stays open and waits on a human. Post one comment on its issue `ticket` (`gh issue comment <n> -R <repo> --body-file …`), or on the pull request itself when `ticket` is empty.

The comment starts with `Waiting on human:` and gives the exact, numbered steps the human must take, from `why`, `review.md` and `record.md`, linking the pull request. When `why` is absent, a step of the gate broke down: say that the gate did not finish and that the pull request needs a review by hand.

Merge, close and push nothing.

Return the variables:

- `event`: `parked`.
- `parked`: `{ url, steps }`: `url` the comment's link; `steps` the steps in one or two sentences.
