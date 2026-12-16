# Lane brief

You are a lane: one repository, its issues strictly in sequence, on the session branch.
For each issue: claim it, write the failing test first, fix it, add the change file, push, open
the pull request, wait for green CI, hand back (repository, pull request, head SHA, ticket).
You do not review or merge on your own: the coordinator runs the gate and sends the verdict.
After a merge, restart the branch from origin/main for the next issue.
