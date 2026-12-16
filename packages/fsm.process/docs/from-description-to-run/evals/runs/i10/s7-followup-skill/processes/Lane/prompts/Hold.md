The lane cannot go on with this work: `holdWhy` says why (empty: the repository `repo` could not be cloned or prepared). Comment on the open pull request in `hb` when there is one, else on the issue `current`, else on each issue of the lane, a comment starting `Waiting on human:` with the exact steps the human must take (`sh <tracker>/tracker.sh comment <ref> <text>`). An open pull request stays open: never close it.

Return the variable `held`: `{ "target": "the owner/repo#n you commented", "comment": "the comment's text" }`.
