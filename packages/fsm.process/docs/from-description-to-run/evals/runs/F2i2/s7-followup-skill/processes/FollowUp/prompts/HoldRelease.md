The version pull request `relPr` of `relRepo` waits on the human for the reason in `holdWhy`. Comment on the version pull request what they must do. Merge nothing and close nothing.

The comment starts with `Waiting on human: ` and gives the exact steps:

- `first publish of <package>`: the comment is `Waiting on human: first publish of <package>`, then the repository's own steps from its `PUBLISHING.md` or `ci.yml` (in `relCheckout`): a human publishes the package's first version and adds its npm trusted publisher. The version pull request stays open, because its publish would 404.
- no trusted publisher: one `npm trust github …` command per package named, with this repository and its publish workflow file, then "re-run the failed publish job". No code change is needed.
- anything else: what the gate, the job or npm shows, and the step to take.

When a comment with these steps is already there, post no second one. Return `releaseCommentUrl`, `releaseSteps` (the same steps on one line, commands included, without the words "Waiting on human") and `event`: `releaseHeld`.
