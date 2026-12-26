Read `labelMapping`, `trackerConfig` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Collect the open items in three buckets, each oldest first:
- `unlabeled`: no category and no state label;
- `needsTriage`: labelled `needs-triage`;
- `needsInfoReplied`: labelled `needs-info`, with activity of the reporter since the last triage notes.

Use the label strings of `labelMapping`. When `trackerConfig.prsInScope` is true, include PRs, but only external ones, as `trackerConfig.external` defines them; else leave PRs out. Change no label.

Return `attentionList` with the three buckets, empty ones included.

Return the variable `event`, one of:

- `failed`: the tracker query failed. Return `failure` too: what failed and what was already done.
- `empty`: the query succeeded and the three buckets together hold no item.
- `found`: the query succeeded and the three buckets together hold at least one item.
