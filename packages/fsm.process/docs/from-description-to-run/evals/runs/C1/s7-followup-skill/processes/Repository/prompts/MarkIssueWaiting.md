The issue `issue` cannot go on without a human. How this step was entered says why; when it waited for a lower release, `neededRepository` is the blocked one.

Leave any open pull request (`pullRequest`) open and untouched. Comment on the issue in `repository`, as `docs/agents/issue-tracker.md` writes it, a line `Waiting on human: …` followed by the exact steps the human must take, numbered.

Return `issueWaiting`: `issue` (the ref), `why` (one sentence), `url` (the comment's address) and `steps` (each step as one text, in order).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
