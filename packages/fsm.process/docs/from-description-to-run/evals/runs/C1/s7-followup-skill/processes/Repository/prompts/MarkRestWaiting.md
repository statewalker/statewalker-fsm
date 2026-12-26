The lane of `repository` stopped: the human gave no other branch name, and the open pull request of the last entry of `blockers` blocks the branch. Leave that pull request untouched.

On each issue of `issues` that `results` does not hold, comment `Waiting on human: …`, naming that pull request and the steps: settle it, or name another branch.

Return `restMarked`: `ref` and `url` (the comment's address), one entry per issue.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
