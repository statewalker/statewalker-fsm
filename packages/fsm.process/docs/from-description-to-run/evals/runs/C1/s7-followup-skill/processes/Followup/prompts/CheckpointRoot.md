Checkpoint the root ticket `rootTicket`: post one comment, as `docs/agents/issue-tracker.md`, "Checkpoints", writes it.

```
Progress:

| Issue | Pull request | Release |
| --- | --- | --- |
<issueTable, as it is>

Waiting on human: <one such line per item of waitingList, with its steps>
```

Leave the `Waiting on human:` lines out when `waitingList` is empty. Name the issues of `setAsideList` with their reasons under the table. Return `checkpointUrl`, the comment's address.

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
