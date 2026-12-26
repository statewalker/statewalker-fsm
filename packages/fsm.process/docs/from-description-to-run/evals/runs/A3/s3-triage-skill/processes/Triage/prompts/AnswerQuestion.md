Answer the maintainer's `question` about the items of `repo`, by querying its tracker with `gh`, always naming the repository (`gh issue list -R <repo> --state open --limit 200 --json number,title,labels,createdAt`; `gh pr list -R <repo> …` too when `prsInScope` is true). Only read: change nothing.

`labels` maps each canonical role (`ready-for-agent`, …) to the label string the tracker uses.

Write `answer.md`: a first line with how many items match, then one line per item, oldest first: `- #<number> <one-line summary>`. When none matches, say so. Return `numbers`, the numbers listed (an empty list when none), and `event`: `answered`.
