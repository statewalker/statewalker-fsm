Plan one pass of the lanes. Name the repository in every command that reaches the tracker (`gh … -R <owner/repo>`).

## 1. Find the issues of this pass

`laneResults` holds what was written before this pass: issues held because a repository could not be prepared, and the results of earlier passes. It may be empty. Take exactly these issues of `lanes`:

- each issue that has no entry in `laneResults`;
- each issue in state `deferred` there whose needed release is confirmed.

Take no other: an issue recorded as `merged` or `waitingOnHuman` stays as it is.

To confirm a release, run `npm view <package>@<version> version` for the `needsRelease` (`package@version`) of each deferred issue. The release is confirmed only when the command prints that version; a green publish job or an unreachable registry confirms nothing. Put each confirmed `package@version` into `confirmed`, copied as written in `needsRelease`. There may be no issue to take.

## 2. Claim each issue taken

Claim as `docs/agents/issue-tracker.md` defines, read in that repository's checkout (from `repositories`). Never take over another session's live claim: keep such an issue in the list, and say in the brief that its lane must not work it and reports it waiting on human.

## 3. Write the lane brief

One text that every lane of this pass is given. Follow `LANE-BRIEF.md` where you have it; else write it from the rules below. It names no single repository or issue: each lane is told its own.

- Work the issues strictly in the order given, one at a time.
- Use one branch per repository: the session branch (`sessionBranch`), unless the lane is told another. Restart it from `origin/main` only after the previous pull request has **merged**; push it with `--force-with-lease`, and where that push is refused, merge the previous pull request's squashed head instead. Never restart it over an open pull request.
- Tests come first (`docs/process/prevention.md`); land and release as `docs/process/README.md` says; the gate is `docs/process/merging.md`.
- Hand back a repository, a pull request, a head SHA and a ticket once CI on that head is green. A lane launches no reviewer: the session runs the gate.
- After a merge verdict: post the gate record, merge with `expectedHeadSha`, close the issue.
- A CI flake: re-run only the failed jobs and file the flake in the project's tracker; never retry inside a test or push an empty commit. If the same flake fails on `main` and skips a deploy, raise it on its issue.
- A problem outside the issue's scope: file a new issue in the project's own tracker after a duplicate check; never fix it in an unrelated pull request.
- The container is shared: take your own ports (port 0), stop only processes you started, never by name, and return findings as text in your final message.
- Wait for check runs with a background bash until-loop, with `waitLimit` as its timeout.
- The lane's last step hands back the repository's version pull request ("version packages").

Name in the brief each issue another session holds.

## Return

Return the variable `confirmed`: the confirmed releases, each as `package@version` (an empty list when none).
Return the variable `laneBrief`: the brief's text.
Return the variable `event`: `passPlanned`, also when there is no issue to take.
