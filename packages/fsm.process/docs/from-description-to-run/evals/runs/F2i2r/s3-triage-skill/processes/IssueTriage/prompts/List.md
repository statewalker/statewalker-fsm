Query the issue tracker of the repository `tracker` with its CLI (`gh … -R <tracker>`). Read only: change nothing in it.

`labels` maps each canonical role to the label string the tracker uses; work with the canonical names.

What to find, by `query`:

- `attention`: three buckets of open items. `unlabeled`: no state role, never triaged. `needs-triage`: evaluation in progress. `needs-info`: only those where the reporter was active (a comment, an edit) after the last triage notes.
- a state role: every item carrying it, all with the bucket `requested`.

When `prsInScope` is true, include pull requests too (kind `PR`), but only external ones: `externalRule` says who is external. A collaborator's pull request is not triage work. When it is false, list issues only.

Return `found`, one entry per item: `bucket`, `kind` (`issue` or `PR`), `ref` (`#42`), `created` (its creation date, ISO), `summary` (one line saying what it is about). Return an empty list when nothing matches.

Return `event`: `listed` when `query` is `attention` and you found something, else `shown`.

Give each variable to `submit_outputs` as an argument of its own (`event`, `found` as a list), never wrapped in one `outputs` argument.

When the tracker cannot be reached, return nothing.
