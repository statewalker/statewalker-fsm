Read `requestKind`, `labelMapping`, `trackerConfig`, `trackerConfigPath`.

Query the open items only. Translate between canonical role names and the tracker's label strings with `labelMapping`. Reach the tracker as `trackerConfig.tracker` says, naming the repository in every command. Take PRs only when `trackerConfig.prsCovered` is true, and then only external ones, as `trackerConfig.externalPrs` defines them.

For `attention-list`, put each item in the first bucket it fits:

1. `unlabeled`: none of the five state roles, never triaged.
2. `needs-triage`: evaluation in progress.
3. `needs-info`: only with reporter activity since the last triage notes (without notes, since the item was opened).

For `ready-for-agent-list`, take the items in `ready-for-agent`. Read only: change no role, also not for an item whose reporter replied.

Return:

- `attentionItems`, for `attention-list`: `[{ "ref": "#42", "type": "issue" or "pr", "opened": "2026-01-31", "summary": one line, "bucket": "unlabeled", "needs-triage" or "needs-info" }]`, `[]` when none.
- `readyItems`, for `ready-for-agent-list`: the same without `bucket`, `[]` when none.
- `maintainerMessage`: with `attentionEmpty`, that nothing needs attention; with `actionFailed`, see below.
- `event`, one of:
  - `actionFailed`: a query failed.
  - `readyListed`: the ready-for-agent items are listed, also when there are none.
  - `attentionEmpty`: all three buckets are empty.
  - `attentionFound`: at least one bucket holds an item.

When an outside action fails, stop there and undo nothing: report `actionFailed`, with `maintainerMessage` telling the maintainer what failed and what was already done, that is nothing: no change was made.
