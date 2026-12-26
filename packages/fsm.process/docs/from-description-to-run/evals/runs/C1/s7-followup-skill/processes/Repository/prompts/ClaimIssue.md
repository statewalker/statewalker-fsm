You are the session. Claim the issue `issue` in `repository`, as `docs/agents/issue-tracker.md` defines a claim. First read the issue: if somebody else holds a live claim on it, claim nothing.

Return `event` (`claimed` or `alreadyClaimed`) and `claim`: `issue` (the ref), `url` (the claim's address) and `claimedBy` (who holds it: you, or the other).

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
