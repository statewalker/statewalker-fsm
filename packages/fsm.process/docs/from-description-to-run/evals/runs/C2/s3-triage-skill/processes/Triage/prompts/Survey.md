Query the issue tracker and sort its open items into three buckets. Run tracker commands only on the repository `repo` (`cd` there, and name the repository where the tool takes it: `gh … -R <owner/name>`, taken from the config). The tracker config is `trackerConfig` inside `repo`. Change nothing in the tracker or the repository.

1. `unlabeled`: items without any triage role, never triaged.
2. `needsTriage`: items whose state role is `needs-triage`.
3. `needsInfo`: items whose state role is `needs-info` and whose reporter was active after the last triage notes. Leave the others out.

`labels` gives the label string of each canonical role. When the config puts PRs in scope, include external PRs only: the config says who counts as external, and a collaborator's PR is not triage work.

Each entry is `{ ref: "#<number>", kind: "issue" | "pr", opened: "YYYY-MM-DD", summary }`, the summary one line; `needsInfo` entries also have `notedAt` (the last triage notes) and `repliedAt` (the reporter's last activity), as ISO times. Order each bucket oldest first by `opened`. An empty bucket is `[]`. Return `event`: `surveyed`.
