Query the issue tracker `tracker`, the way `trackerConfig` says, for the open items that need attention. Name the repository in every command (`gh … -R <tracker>`). Only read: change nothing. `labels` gives the tracker's label string for each role.

An item belongs in one bucket:

1. `unlabeled`: it carries none of the seven role labels, so it was never triaged.
2. `needs-triage`: it carries that label, its evaluation is in progress.
3. `needs-info`: it carries that label and its reporter commented or edited it after the last triage notes (a comment with the heading `## Triage Notes`). Leave out the ones whose reporter was silent.

Issues always count. Pull requests count only when `pullRequests` is true, and then only those of an external author (`trackerConfig` says who is external): a collaborator's pull request is work in flight, not triage work.

Return through `submit_outputs`:

- `items`: one entry per item: `ref` (`#42`), `type` (`issue` or `pr`), `external` (whether its author is external), `bucket`, `since` (its creation date, `YYYY-MM-DD`), `summary` (one line saying what it asks).
- `event`: `gotItems`, or `listed` with an empty `items` when nothing needs attention.

If the tracker cannot be read, submit nothing and say why.
