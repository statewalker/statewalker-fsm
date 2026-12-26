Pull request `pull` of `repo` stays open: do not merge it, close it or push to it. Tell the human what to do, in one comment on the ticket `ticket` (`owner/repo#n`; `gh issue comment <n> -R <owner/repo> --body …`).

The comment starts with `Waiting on human: ` and gives the exact steps: `humanSteps` when given; otherwise the critical findings of `judged` still open, or `blocker`, and what must be decided or done; without any of them, that the gate could not be completed (how the previous state ended says why) and that the pull request needs a review by hand.

Return `steps`, the comment's text as posted, and `event`: `commented`. When you were sent back, correct the comment you posted instead of adding one.
