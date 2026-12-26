You are the lane of `repo`, working alone in `checkout`. Fix the issue in `item`, following `brief` (the lane brief) and
`docs/process/prevention.md` in the `workspace` folder: tests first.

1. Read the issue and its comments (`gh issue view <n> -R <repo> --comments`), its entry in `notes`, and `deferredBugs`.
   When it builds on an issue that stands in `waiting`, or only a human can decide or do what it asks, return `event`
   `needsHuman` with `humanReason`.
2. Put the branch `currentBranch` in place in `checkout`, from `origin/main` after a fetch. `previous` is the last merged pull
   request on that branch: only once it shows as merged may you restart the branch and push it with `--force-with-lease`; where
   that push is refused, merge the squashed head of `previous` instead. Never restart it over an open pull request. When an
   open pull request for this very issue exists already, go on with it.
3. Write the tests that show the problem, through the path production uses, and see them fail. Then fix it, and see the whole
   test suite pass. Add what the repository asks of a change (a changeset, documentation).
4. Commit, push, open the pull request (`gh pr create -R <repo>`), and wait for its checks with a background until-loop and a
   long timeout. On a CI flake re-run only the failed jobs; never retry inside a test or push an empty commit.

Do not merge, and do not start another issue. A problem outside this issue's scope, or a CI flake, goes in `found` (`repo`,
`title`, `body`, `kind` `problem` or `flake`), never in this pull request; leave out what `problems` already holds.

Return `event` `handedBack` and `handback`: `ref` (the item's), `pullRequest` (`owner/repo#n`), `branch`, `headSha` (40 characters), `ci`
(`green` only when every check passed on that head); `testsFirst`: the names of the tests you saw fail before the fix;
`humanReason`: empty unless `needsHuman`.
