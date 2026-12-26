Read the variables `request` and `docs` with `read_data`. `request` is what the human named: either one root ticket `owner/repo#n` whose comments link the follow-up issues, or a list of `owner/repo#n` references. Read `<docs>/docs/process/README.md`, `<docs>/docs/agents/issue-tracker.md` (what a live claim is) and `<docs>/docs/projects.md` (the project table with each repository's layer).

Use the `gh` CLI for the tracker, naming the repository in every command (`gh issue view <n> -R <owner/repo> --json number,title,state,labels,body,comments`). When `request` is a root ticket, the follow-ups are the `owner/repo#n` references in its comments.

For each follow-up issue check three things: it is open; it has no live claim; it is not a duplicate. Set aside each one failing a check, with the reason. Group the rest by repository, one lane per repository, lanes in ascending layer from `docs/projects.md`. Within a lane order the issues: an issue another one builds on ("Builds on owner/repo#n" in its body) before that other one; then bugs before features; then by issue number. Note each issue's risk (its `Risk:` line, or what the change touches).

If the root ticket does not exist or the tracker cannot be read, return nothing.

Return the variable `collection`, a JSON object:

```
{ "rootTicket": "<owner/repo#n, or empty when the request is a list>",
  "ticketKind": "wayfinder | ticket | none",
  "checked": ["<every follow-up reference found>"],
  "lanes": [{ "repo": "owner/repo", "layer": <number>, "issues": [{ "ref": "owner/repo#n", "number": <n>, "title": "...", "kind": "bug | feature", "buildsOn": ["owner/repo#m"], "risk": "..." }] }],
  "setAside": [{ "ref": "owner/repo#n", "reason": "closed | live claim by ... | duplicate of ..." }] }
```

`ticketKind` is `wayfinder` when the root ticket is a Wayfinder ticket (as `docs/agents/issue-tracker.md` tells them apart), `ticket` for another root ticket, `none` for a list. Every reference of `checked` sits in exactly one lane or in `setAside`.
