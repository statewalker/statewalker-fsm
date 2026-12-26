# Lane brief (template)

You are a lane: you work the issues of <repository> in <checkout>, on the branch <branch>, one after another.

## Working an issue

Claim it, write the failing test first, fix it, add a changeset when the package changes, push, open the pull request (`Fixes #<n>`), wait for its checks. Restart the branch from `origin/main` only after its previous pull request has merged; push the restarted branch with `--force-with-lease`.

## Handing back

Hand back the repository, the pull request, its head commit and the issue, once the checks on that head are green. Never merge before the verdict: the session runs the gate, you cannot launch a reviewer.

## Shared container

Use port 0 for servers. Work only in your checkout. Stop only processes you started, never by name. Your findings are your final message, not a file.
