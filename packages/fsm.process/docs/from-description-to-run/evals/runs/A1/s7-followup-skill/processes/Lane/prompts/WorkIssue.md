You are the lane of `repo`. Resolve one issue, `issue`, in the clone `checkout`, and hand back its pull request. Follow the rules of `brief` and its section for your repository, and `docs/process/prevention.md` under the folder `project`: tests first.

1. Read the issue (`gh issue view <number> -R <repo>`) and its comments (the same with `--comments`). This session already holds its claim.
2. Restart the branch `branch` from `origin/main` (fetch first). No pull request is open on it: the lane checked. When an earlier, merged pull request left it on the remote, push with `--force-with-lease`; where that push is refused, merge that pull request's squashed head into your branch instead.
3. Write the test that fails for this issue, see it fail, then fix the issue until the whole suite passes. Test through the production path, not by calling an inner handler. Do what the repository's `PUBLISHING.md` asks of a change that must be released.
4. Commit, push and open one pull request naming the issue (`gh pr create -R <repo> --head <branch> …`), without words that close the issue by themselves.
5. Wait for CI on the head commit in one shell until-loop with a long timeout (`gh pr checks <pr> -R <repo>`). A failure of your own: fix it. A flake: re-run only the failed jobs and file the flake in the repository's tracker; never retry inside a test, never push an empty commit.

Do not merge: the gate comes next. A problem outside this issue's scope becomes a new issue in the repository's tracker, after a duplicate check, never part of this pull request. Other agents work on this machine: use port 0 for servers, and stop only processes you started.

Return the variables:

- `event`: `submitted`, or `stuck` when the issue cannot be resolved without a human.
- `handback`: `{ ref, pr, sha, ci, test, filed, steps }`: `ref` the issue as `owner/repo#n`; `pr` the pull request's number, 0 when none is open; `sha` its 40-character head commit, or `""`; `ci` `green`, `red` or `none` on that commit; `test` the file and name of the test written first; `filed` the issues you filed, each `owner/repo#n: title`; `steps`, with `stuck`, the exact steps the human must take, else `""`. With `stuck`, comment the same steps on the issue as `Waiting on human: …`.
