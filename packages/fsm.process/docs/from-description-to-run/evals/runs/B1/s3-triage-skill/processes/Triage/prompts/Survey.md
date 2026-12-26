Read the tracker config at `trackerConfig`, then query the tracker for `repo`, with the labels that `labels` maps to the canonical roles. Change nothing on the tracker.

Return `prsInScope`: whether the config makes external pull requests a request surface. When it does, cover external PRs too, by the config's definition of external: a collaborator's PR is never listed. When it does not, list issues only.

Return `items`, one entry per open item found (for `wontfix`, closed ones too), `[]` when there is none:

- `number`: digits only; `kind`: `issue` or `pr`; `title`; `created`: its creation date, `YYYY-MM-DD`;
- `summary`: one line on what it asks or reports;
- `bucket`, spelled exactly:
  - when `mode` is `attention`: `Unlabeled` (no triage role at all: never triaged), `needs-triage` (evaluation in progress), or `needs-info with reporter activity` (in needs-info, and its reporter commented, edited or pushed after the last triage notes; leave out a needs-info item whose reporter was silent since);
  - when `mode` is `query`: the canonical state role in `asked` that the item carries.
