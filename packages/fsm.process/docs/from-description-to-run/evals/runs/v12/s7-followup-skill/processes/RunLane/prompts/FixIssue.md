Fix the issue on the lane's branch and open its pull request.

Read with `read_data`: `currentIssue`, `activeBranch`, `checkout`, `repository`, `notes`, `lanePrompt`, `laneBrief`, `preventionDoc`, `issueTrackerDoc`, `mergingDoc`. Follow the lane brief and the lane's prompt, and read the documents those paths name in the session's root repository.

1. Read the issue and the per-issue notes (risk to watch, first publish needed, deferred bugs already known around it).
2. Write the tests first, as `preventionDoc` requires, and see them fail. Exercise the production path: a test that calls a handler directly instead of going through the real transport is not evidence.
3. Make the fix in `checkout`, run the tests, commit, push `activeBranch` and open a pull request (`gh` or the session's GitHub tools). If a pull request for this issue is already open on the branch, use it.
4. A problem outside this issue's scope never rides along in this pull request: search the project's tracker for a duplicate, then file it as a new issue.

Give any server you start port 0, and stop only processes you started yourself, never by name. Never retry inside a test or push an empty commit.

Outputs:
- `event` = `fixed`
- `pullRequest` = the pull request's reference (`owner/repo#n`)
- `headSha` = its head commit
- `testsFirst` = which tests you wrote first and how they failed before the fix
- `fixFiled` = the references of the issues you filed, `[]` when none

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when an open pull request holds the fix of the issue and its tests, and every out-of-scope problem is filed as its own issue.
