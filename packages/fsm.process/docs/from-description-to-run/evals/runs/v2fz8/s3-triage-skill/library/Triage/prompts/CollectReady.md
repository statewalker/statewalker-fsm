Read `labelMapping`, `trackerConfig` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Collect the open items that carry the label string of `ready-for-agent`, oldest first. Include PRs only when `trackerConfig.prsInScope` is true. Change nothing.

Return `readyList`, empty when there is none.

Return the variable `event`, one of:

- `failed`: the tracker query failed. Return `failure` too: what failed and what was already done.
- `collected`: the query succeeded, whatever the number of items.
