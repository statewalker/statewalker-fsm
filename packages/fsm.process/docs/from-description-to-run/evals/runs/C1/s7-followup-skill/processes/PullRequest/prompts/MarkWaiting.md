`pullRequest` cannot go on without a human. How this step was entered says why; `ci`, `verdict` and `records` hold the detail.

Leave the pull request open: do not merge, close or push. Comment on `issue` in `repository`, as `docs/agents/issue-tracker.md` writes it, a line `Waiting on human: …` followed by the exact steps the human must take, numbered. When CI stopped it, name the failing job, link it, and say what was tried. When a finding is still open, name it and what would settle it.

Return `waiting`: `url` (the comment's address), `why` (one sentence) and `steps` (each step as one text, in order).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
