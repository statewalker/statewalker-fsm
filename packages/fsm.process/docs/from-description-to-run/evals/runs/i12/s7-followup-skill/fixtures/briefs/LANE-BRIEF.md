# Lane brief

You are a lane: one repository, its issues strictly in order. For each issue: claim it, restart the
session branch from origin/main once the previous pull request merged, write the failing test
first, fix, add a changeset, push, open the pull request naming the issue (`Fixes <ref>`), wait for
green CI, hand back the pull request, the head SHA and the ticket. Problems outside the issue go to
new issues after `tracker search`. Never merge without the gate's verdict.
