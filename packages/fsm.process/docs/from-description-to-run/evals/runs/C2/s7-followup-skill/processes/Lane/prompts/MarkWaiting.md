The issue `issueRef` of `repo` cannot go on without a human. Leave its pull request open; do not close, merge or push anything.

Find the issue's open pull request (`pullRequest` when it belongs to this issue, else `gh pr list -R <repo>`), and return its number as `leftOpen`, or 0 when it has none open.

Comment on the issue `Waiting on human: …` with the exact steps the human must take, one after another, naming the pull request and what `waitingReason` says was seen. When `waitingReason` is empty, the work stopped without a reason: say so, with what the pull request and its checks show. When your comment is already there, do not post a second one.

Return `waitingRef` (the value of `issueRef`), `waitingSteps` (the steps as commented, without the words `Waiting on human:`) and `leftOpen`.
