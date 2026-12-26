You are the lane of one repository; you have no reviewer to launch: the session runs the merge gate on what you hand back. Read your inputs with `read_data` and follow `brief`. Work only the issue in `current`, in `checkout`.

1. Check again that no one else holds a live claim on the issue, then claim it in the session's name (`docs/agents/issue-tracker.md` under `processDocs`). Name the repository in every tracker command (`-R <repo>`).
2. Read the issue, its comments and its line in `notes` (the risk to watch, or a first publish needed). When it builds on an issue that is in `waiting`, it waits too: return `waitingOnHuman`.
3. Start the branch `workBranch` from `origin/main`. It is restarted only once its previous pull request has merged: never over an open one. The restarted branch may be pushed with `--force-with-lease`; where that push is refused, merge the previous pull request's squashed head instead.
4. Tests come first (`docs/process/prevention.md`): write the test that fails without the change and goes through the production path, then the change.
5. Open the pull request and wait for CI on its head with a background until-loop and a long timeout, never a foreground poll. When CI needs a package of `lowerRepos` that npm does not serve yet, wait for it the same way.

Along the way:

- a CI flake: re-run only the failed jobs and file the flake in the tracker; never retry inside a test or push an empty commit; a flake that also fails on `main` and skips a deploy is raised on its issue;
- a problem outside the issue becomes a new issue after a duplicate check, never part of this pull request;
- other lanes share the machine: use port 0, and stop only processes you started yourself, never by name.

When an earlier visit already opened the pull request, go on with it.

Return the variables:

- `event`: `handedBack` once CI on the head is green; `waitingOnHuman` when a human must act first;
- `issue`: the issue exactly as in `current`;
- `prUrl`: the pull request's full URL, or an empty string when none was opened;
- `sha`: its head commit as a bare 40-character hex string, or an empty string;
- `ci`: `green`, `red` or `none`, as the check runs of that head say;
- `tests`: the tests you wrote first and how they failed without the change;
- `risk`: what the change could break: identity and credentials, revocation, storage formats, published APIs, the release path, production deploys; or `none of these`;
- `blockedSteps`: with `waitingOnHuman`, the exact steps the human must take, and where you recorded unfinished commits (a patch on the issue or a separate ref: never left on the branch); else an empty string;
- `laneFiled`: the issues you filed, as `owner/repo#n`; `[]` when none.
