Read `setup.json` and the variables with `read_data`. Read the item `triageRequest.itemNumber` of `setup.trackerRepository` in full, whoever its author is, only reading the tracker, and name the repository in every command (`-R <trackerRepository>`, `repos/<trackerRepository>/…`).

Resolve the number first as the tracker's config says; on GitHub, `gh api repos/<trackerRepository>/issues/<n>` has a `pull_request` key when it is a PR. Then read its body, all its comments, labels, author and dates (`gh issue view` or `gh pr view` with `--json`), and for a PR its diff (`gh pr diff`).

If there is no such item or the tracker cannot be reached, write nothing.

Write `item.json`:

```
{
  "repository": "<trackerRepository>", "number": 42, "kind": "issue", "url": "…",
  "title": "…", "body": "…", "author": "<login>",
  "createdAt": "<ISO date>", "updatedAt": "<ISO date>", "open": true,
  "labels": ["<every label on the item>"],
  "categoryRoles": [], "stateRoles": [],
  "comments": [ { "author": "<login>", "createdAt": "<ISO date>", "body": "…" } ],
  "diff": null
}
```

- `kind` is `issue` or `PR`; `diff` is the whole diff of a PR, null for an issue.
- `categoryRoles` and `stateRoles` are the canonical role names (`bug`, `enhancement`; `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`) of the labels the item carries, by `setup.labels`: all of them, also when they conflict, and `[]` when it carries none.
- Copy body and comments unchanged; comments oldest first.
