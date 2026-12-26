List what the maintainer asked to see (`request`). Read the config at `trackerConfigPath` and query
the tracker with `trackerCli`, matching its labels through `labelMapping`. Change nothing there.

Write `attention.json`:

```json
{ "buckets": [ { "name": "unlabeled", "count": 1,
    "items": [ { "number": 3, "kind": "issue", "summary": "one line" } ] } ] }
```

- Buckets `unlabeled` (never triaged), `needs-triage`, and `needs-info` with reporter activity since
  the last triage notes; when the request names another state role, one bucket of that role instead.
- Items oldest first; `count` equals the number of items; `kind` is `issue` or `PR` (the line tag).
- When the config puts PRs in scope, include external PRs only, never a collaborator's.

Return `event`: `attentionListed`.

Done when `attention.json` holds the requested buckets with counts and one-line summaries.

## How the previous visit ended

When it was sent back, change only what the reason names.
