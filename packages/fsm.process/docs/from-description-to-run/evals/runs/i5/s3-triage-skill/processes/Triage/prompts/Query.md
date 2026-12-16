The tracker is the folder in the `tracker` variable: `config.json` (label mapping in `labels`, `prsInScope`,
`collaborators`) and one `issues/<n>.json` per issue or PR (`kind` is `issue` or `pr`, `labels` are label strings,
`comments` have `author`, `date`, `body`). Read them with `Bash`/`Read`. Only open items count.

When `prsInScope` is true, include PRs, but only *external* ones (author not in `collaborators`); otherwise issues only.

- `mode` = `attention`: three buckets, oldest first (by `createdAt`):
  1. `## Unlabeled (<n>)`: items with no triage role label at all.
  2. `## needs-triage (<n>)`.
  3. `## needs-info with reporter activity (<n>)`: needs-info items where the reporter commented after the last comment
     holding `## Triage Notes`.
- `mode` = `ready`: one bucket `## ready-for-agent (<n>)`.

Write `survey.md`: a first line `# What needs attention (<total>)` (or the single bucket heading), then each bucket heading
with its count and one line per item: `- [PR] #45 <title> (<createdAt>, @<author>)` or `- [issue] …`, `- none` for an
empty bucket. Set `count` to the total number of items listed (a number).
