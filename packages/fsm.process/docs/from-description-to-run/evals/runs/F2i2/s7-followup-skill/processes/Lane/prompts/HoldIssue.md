`issue` waits on the human for the reason in `holdWhy`. Comment on the issue: `Waiting on human: ` and the exact steps they must take, naming its open pull request when `pr` is above 0. Leave the pull request open, merge nothing, close nothing. When a comment with these steps is already there, post no second one.

Return `holdUrl` (the comment's URL), `issueSteps` (the same steps on one line, without the words "Waiting on human") and `event`: `issueHeld`.
