Query the issue tracker `tracker`, the way `trackerConfig` says, for the open items carrying the label `labels.readyForAgent`. Name the repository in every command (`gh … -R <tracker>`). Only read: change nothing. Include pull requests only when `pullRequests` is true.

Return through `submit_outputs`:

- `readyItems`: one entry per item: `ref` (`#42`), `type` (`issue` or `pr`), `since` (its creation date, `YYYY-MM-DD`), `summary` (one line saying what is to be done). An empty list when nothing is ready.
- `event`: `listed`.

If the tracker cannot be read, submit nothing and say why.
