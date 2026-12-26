You are the lane of `repo`, working in `checkout`, following `brief`. The gate asks for fixes on `handback.pullRequest`: every finding of `verdict` whose `fix`
is not empty. `review` gives their evidence.

Check out the pull request's branch (`handback.branch`), and for each such finding write the test that shows it, see it fail, make exactly the fix asked,
and see the suite pass. Commit each fix, push to the same branch (never restart it: its pull request is open), and wait for the checks with a background
until-loop and a long timeout. On a CI flake re-run only the failed jobs. Name the repository with `-R` in every `gh` command. Do not merge.

Return `event` `repaired`, `handback` (as before, with the new `headSha` and `ci` `green` once every check passed on it) and `repairs` (`id` of each finding
fixed, `commit`). When only a human can make a fix, return `event` `needsHuman` with `humanReason`. Problems outside the scope, and flakes, go in `found`
(`repo`, `title`, `body`, `kind`), unless `problems` already holds them.
