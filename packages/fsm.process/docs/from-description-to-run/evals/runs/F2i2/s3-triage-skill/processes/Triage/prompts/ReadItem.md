Read the item `itemRef` in the tracker `tracker`, with its labels and comments. `trackerConfig` says how, and whether the number is an issue or a pull request. The item was named by the maintainer, so read it whoever its author is. Name the repository in every command (`gh … -R <tracker>`). Only read: change nothing.

`labels` gives the tracker's label string for each role; return the canonical role names, not the label strings.

Return through `submit_outputs`:

- `itemKind`: `issue`, or `pr` for a pull request.
- `itemTitle`: its title.
- `categoryRoles`: those of `bug`, `enhancement` it carries, else an empty list.
- `stateRoles`: those of `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix` it carries, else an empty list. Return all of them, also when they conflict.
- `reporterReplied`: whether its reporter commented or edited it after the last triage notes (a comment with the heading `## Triage Notes`); `false` when there are no such notes.
- `event`: `found`, or `notFound` alone when the tracker has no such item.

If the tracker cannot be read at all, submit nothing and say why.
