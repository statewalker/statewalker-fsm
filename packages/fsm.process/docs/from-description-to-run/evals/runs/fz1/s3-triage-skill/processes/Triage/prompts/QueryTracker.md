Read `setup.json` and the variables with `read_data`. Query the tracker named by `issueTracker`, only reading it, and name the repository in every command: `-R <trackerRepository>` (or `repos/<trackerRepository>/…` with `gh api`). `gh` lists 30 items by default: pass a `--limit` above the number of open items. `gh issue list` leaves PRs out: query them on their own.

If the tracker cannot be reached, write nothing.

Which open items, translating roles to labels with `setup.labels`:

- `triageRequest.route` is `attention`: three buckets, in this order.
  1. `unlabeled`: never triaged, so carrying none of the five state labels.
  2. `needs-triage`: carrying its label.
  3. `needs-info`: carrying its label, with a comment or edit by the item's own author after the last triage notes (the last comment with the heading "Triage Notes"; when there is none, the moment the label was added). Leave out the others.
- `triageRequest.route` is `roleList`: one bucket named after `triageRequest.state`, every open item carrying its label.

PRs: only when `setup.prsInScope` is true, and then only those whose author is external by `setup.external` (read `author_association` with `gh api repos/<trackerRepository>/pulls/<n>`; when the config defines nothing, an author who is not OWNER, MEMBER or COLLABORATOR). A collaborator's PR is left out.

Write `list.json`, each bucket's items oldest first by `createdAt`, an empty bucket with count 0 and no items:

```
{
  "repository": "<trackerRepository>",
  "prsInScope": true,
  "buckets": [
    { "name": "unlabeled", "count": 1, "items": [
      { "number": 42, "kind": "issue", "tag": "[issue]", "title": "…", "author": "…", "createdAt": "<ISO date>",
        "about": "<one sentence on what the body asks or reports>" }
    ] }
  ]
}
```

- `kind` is `issue` or `PR`; `tag` is `[issue]` or `[PR]` when PRs are in scope, else null.
- A PR also has `"external": true`.
- An item of the `needs-info` attention bucket also has `lastNotesAt` and `reporterActivityAt`, both ISO dates.
