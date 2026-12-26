The issue `issue` of `repository` cannot go on without a human. Leave its pull request (`pullRequest`, empty when there is none) open and unmerged, and post one comment on the issue: `gh issue comment <n> -R <owner/repo> --body …`.

The comment starts with `Waiting on human: ` and gives the exact steps the human must take. Take them from the `steps` of `gate.json` when that file is there and is about this pull request, else from the variable `steps`. Name the pull request when one is open.

Return `markedRef`, the issue's `ref`, and `waitingComment`, the comment word for word.
