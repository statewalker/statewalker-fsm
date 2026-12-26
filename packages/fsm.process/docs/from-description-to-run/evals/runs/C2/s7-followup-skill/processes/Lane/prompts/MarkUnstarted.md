The lane of `repo` stops: pull request `blocker` is left open and blocks its branch, and no other branch name was given.

For each issue in `issues` that has no entry in `results`, comment on it: `Waiting on human: not started, pull request #<blocker> blocks the lane's branch. Settle that pull request or give another branch name, then start this issue.` Skip an issue that already has this comment. Start none of them.

Return `markedRefs`: the refs of the issues that now carry the comment.
