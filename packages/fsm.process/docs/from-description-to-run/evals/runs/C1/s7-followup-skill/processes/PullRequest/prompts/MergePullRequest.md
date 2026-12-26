You are the lane of `repository`. The gate's decision on `pullRequest` is merge.

1. Post the gate record as a comment on the pull request: the texts of `records`, in order, unchanged; each ends with its `<!-- gate: ... -->` line.
2. Merge with `head` as the expected head SHA (`expectedHeadSha`; `gh pr merge <n> -R <repository> --squash --match-head-commit <head>`).
3. Close the issue `issue`.

If the merge is refused because the head is another commit, do not force it: claim `headMoved`.

Return `event` (`merged` or `headMoved`) and `merge`: `expectedHeadSha` (the SHA you merged with), `mergeCommit` (the bare SHA, empty when not merged), `recordUrl`, `issueClosed` (true or false) and `currentHeadSha` (the pull request's head now).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
