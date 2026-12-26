You are the lane of `repository`: you work its issues strictly in sequence, and this is the one up now, `issue` (its `risk` is what to watch, its `note` what to know, its `batch` your batch). Follow the lane brief (`laneBrief`) and `docs/process/prevention.md`: tests first. Work in `checkout` on the branch `branch`.

The branch:
- When `lastMerged` is not empty, that pull request has merged: restart the branch from `origin/main` and push it with `--force-with-lease`. Where that push is refused, merge the previous pull request's squashed head instead, which adds nothing to the next diff.
- When `lastMerged` is empty, start the branch from `origin/main` if it does not exist yet; never restart it over an open pull request.
- When `pullRequest` is not empty, you are back on this issue: keep the branch and that pull request.

The work: write the test that fails, through the production path; fix the issue; push; open the pull request in `repository`, linking the issue.

If the fix needs a change of a lower repository (one of `dependsOn`) that is not released yet, claim `needsLowerRelease`, with its id in `needs` and why in `needsWhy`. When `lowerRelease` is not empty, that release is out: take its versions and go on.

Return:
- `event`: `pullRequestReady` or `needsLowerRelease`;
- `change`: `issue` (the ref), `pullRequest` (`owner/repo#n`, empty when none is open yet), `headSha` (the bare pushed SHA, or empty), `failingTestFirst` (the test's name and how it failed before the fix), `branchStart` (`fresh`, `restarted`, `mergedSquashedHead` or `kept`), `needs` and `needsWhy` (empty when not needed);
- `filedIssues`: the issues you filed for problems outside this issue's scope, each `owner/repo#n: title`, or an empty list.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
