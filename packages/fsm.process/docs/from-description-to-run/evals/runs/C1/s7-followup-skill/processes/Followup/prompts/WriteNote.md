Write the handoff note to `handoff-note.md`. Keep it to what the next session needs to continue, and link what the pull requests and issues already say. `noteReason` says what the issues cannot hold: that comes first.

After it, these sections, each list copied as it is ("none" for an empty one):

```
## Issues

| Issue | Pull request | Release |
| --- | --- | --- |
<issueTable>

## Gate findings fixed before merging

<fixedList>

## Issues filed along the way

<filedList>

## Waiting on human

<waitingList>
```

## Rules that hold in every step

- The documents named here sit under the folder `projectRoot`; follow them, they are not repeated here.
- Name the repository in every command that acts on it (`gh … -R <owner/repo>`).
- A problem outside the issue's scope becomes a new issue in that project's own tracker, after a duplicate check. It never rides along in an unrelated pull request.
- Lanes and reviewers run side by side: take your own ports (port 0), and stop only processes you started yourself, never by name.
- Return your results as text through `submit_outputs`. If something you need is missing or refuses you, write nothing in its place: say what is missing.
