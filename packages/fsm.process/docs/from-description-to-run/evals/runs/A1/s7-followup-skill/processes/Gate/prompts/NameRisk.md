Read pull request `pr` of `repo` (`gh pr view <pr> -R <repo>`, `gh pr diff <pr> -R <repo>`) and, when `ticket` is not empty, its issue. Name the risk the change carries, for a reviewer who will try to break it. You only read.

Return the variables:

- `event`: `named`.
- `risk`: `{ classes, attack }`: `classes` those the change touches among `identity and credentials`, `revocation`, `storage formats`, `published APIs`, `release path`, `production deploys`, or `none of these`; `attack` two or three sentences on what could go wrong in this change and what the reviewer must try to break.
