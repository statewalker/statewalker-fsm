Read the tracker config at `trackerConfig` first: it says how to resolve a bare number such as `item` to an issue or a PR and which commands to use. Use the repository `repo`, naming it in every command (`gh … -R <repo>` on GitHub). Change nothing on the tracker. The maintainer named this item, so read it whoever its author is, collaborator or not.

Write `item.md` with the item as the tracker shows it, nothing summarised away:

- a first line with its number, whether it is an issue or a PR, and its title; then its author, its dates, whether it is open, and its labels;
- `## Body`: the body, as written;
- `## Comments`: every comment in order with its author and date ("none" when there are none);
- for a PR, `## Diff`: the full diff.

Return:

- `itemKind`: `issue` or `pr`;
- `stateRoles` and `categoryRoles`: every canonical role its labels stand for, read through `labels` (which maps canonical role to label); empty lists when none. Return all of them, also when they conflict: do not choose;
- `author`: the author's login, without `@`;
- `authorReplied`: true when the reporter wrote or pushed anything after the last triage notes (the last comment headed `## Triage Notes`), else false;
- `event`: `itemRead`.

When the tracker answers that it holds no such issue or PR, write `item.md` with the one line "The tracker holds no <item>." and return only `event`: `unmatched`. When the tracker cannot be reached, return nothing.
