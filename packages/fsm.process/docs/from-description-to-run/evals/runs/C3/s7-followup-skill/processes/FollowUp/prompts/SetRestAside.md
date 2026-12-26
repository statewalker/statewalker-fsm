Each lane of `lanesSetAside` stopped for good: its branch is held by the last issue it worked (the last entry of its `issues`), and the human gave no other branch name. The issues in its `remaining` were not started.

On each issue in `remaining`, post one comment (`gh issue comment <n> -R <repository>`). When that last entry has a `pullRequest` above 0:

```
Waiting on human: not started, because pull request #<n> (<its issue>) is open on the lane's branch.
1. Give another branch name for <repository>, or settle pull request #<n>.
2. Then start this issue again.
```

When its `pullRequest` is 0, no pull request is known; name none:

```
Waiting on human: not started, because the work on <its issue> stopped and left the lane's branch in an unknown state.
1. Give another branch name for <repository>, or settle what <its issue> left on the branch.
2. Then start this issue again.
```

Do not touch the pull request, the branch or the claims.

Return `restAside`: per issue `ref`, `reason`, `steps` and `comment`, the comment's link. When you are sent back, read the comments again for the missing links; never comment twice.
