Publish the approved tickets (the `ticketList` variable, numbered blockers first) to the issue tracker, whose command line is `node <trackerCli>` (the `trackerCli` variable; run `node <trackerCli> help` for its commands).

- Publish one issue per ticket in dependency order (ticket 1 first), so each ticket's blocking edges can reference the real issue ids of the tickets that block it.
- Use the tracker's native blocking relationship (`--blocked-by <issue ids>`) for each ticket's blockers.
- If the `reference` variable is an existing issue (`#7` or `7`), make each ticket its sub-issue (`--parent <id>`). Do NOT close or modify that parent issue (no `edit`, `close`, `label` or `comment` on it).
- Apply the label in the `readyLabel` variable (`--label <label>`).
- Each issue body, in Markdown:

```
## Parent

#<parent id>          (only when the reference is an issue; otherwise leave this section out)

## What to build

<the ticket's delivers: the end-to-end behaviour, from the user's perspective>

## Acceptance criteria

- [ ] <criterion>
```

  Leave out a `## Blocked by` section: the blockers are set as native edges. Avoid file paths and code snippets.

If the tracker refuses a create, retry it once; if it still refuses, stop and report what was published.

When done, these must exist:

- `published.md`: one line per published ticket, `<ticket number>. <title> → #<issue id>`.
- Return the variable `published`: a JSON array `[{ "ticket": 1, "issue": "#8" }, …]` holding only the tickets the tracker actually created.
