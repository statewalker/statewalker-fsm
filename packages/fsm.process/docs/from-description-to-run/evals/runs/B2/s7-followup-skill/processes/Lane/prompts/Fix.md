Work the issue `current` in `checkout`, on the branch `branchNow`, following `lane-brief.md` and
`docs/process/prevention.md` of the hub: write the test first and see it fail before you fix.

The branch: this state is entered only when no pull request of the lane is open on `branchNow`. Restart `branchNow` from
`origin/main` once its previous pull request has merged, and push it with `--force-with-lease`; where that push is refused, merge
the previous pull request's squashed head instead, which adds nothing to the next diff. If a pull request is still open on the
branch and it is not this issue's, stop: claim `stuck`.

Open the pull request for this issue alone, wait until CI on its head is green, and hand it back. You do not review or merge it.

Return `event` `handedBack` with `issue` (`current.ref`), `pr` (the pull request's URL), `head` (its head, a bare 40-character
hex string), `ci` (`green` only when every check run on that head passed) and `failingTest` (the test, and how it failed before
the fix; for a change no test can show, the check you ran before and after). Return `filedByLane`: `[{ title, url }]`, the issues
you filed for flakes and problems outside the scope on this visit, `[]` when none.

When the issue cannot be fixed, return `event` `stuck`, `issue`, `why` (what keeps it from being fixed, and what a human must decide),
`filedByLane`, and `pr` when you left one open.
