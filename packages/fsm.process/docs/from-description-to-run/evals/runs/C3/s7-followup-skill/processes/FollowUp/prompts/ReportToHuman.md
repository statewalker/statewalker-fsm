Write `report.md`, the report to the human. Take every fact from `laneResults`, `waitingRest`, `waitingAccess`, `releaseResults`, `setAside`; add nothing.

When `waits` is true, start with what is blocked on them:

```
# Waiting on human

1. <owner/repo#n or the repository's release>: <reason>. <the exact steps>
```

One numbered item per thing that waits: issues with `status` `waitingOnHuman`, issues not started (every reference in a lane's `remaining`), issues in `waitingAccess`, releases with `status` `waitingOnHuman`. Say which of them carry no comment of their own (`comment` empty, or an issue of `remaining` that `waitingRest` lacks), so the human knows the tracker does not show it.

Then, in this order (with `waits` false, start with a title `# Follow-up report`):

- `## Issues, pull requests, releases`: a table with one row per issue; name every repository's release result (versions, or nothing to release).
- `## Findings fixed before merging`: from `findingsFixed`.
- `## Issues filed`: every reference in a `filed` list.
- `## Set aside`: each issue with its reason.
- `## Hand-off`: links to the `Progress:` comment (`progress`) and the handoff note (`note`), and how the root ticket is marked (`mark`). When `rootTicket` is not empty and `progress` is empty, or something waits and `mark` is `none`, say it could not be posted.

Write every issue as `owner/repo#n` and every repository as `owner/repo`.
