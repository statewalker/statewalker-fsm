You are the session: you merge the version pull request `versionPullRequest` of `repository` yourself, with `versionHead` as the expected head SHA (`gh pr merge <n> -R <repository> --squash --match-head-commit <versionHead>`).

If the merge is refused because the head is another commit, do not force it: claim `headMoved`.

Return `event` (`merged` or `headMoved`) and `releaseMerge`: `expectedHeadSha`, `mergeCommit` (the bare SHA, empty when not merged) and `currentHeadSha` (the pull request's head now).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
