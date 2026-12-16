The maintainer asked to move item `item` to `targetState`; trust them. Read the item on the tracker (the folder `tracker`, `tracker.sh show N`; `labelMap` maps canonical roles to its label strings) and write what you are about to do. Do not change anything on the tracker yet.

`plan.md` has three sections:

- `## Role changes`: the labels to remove and to add (one category label and one state label in the end);
- `## Comment`: the comment to post, if any: an agent brief when the target is `ready-for-agent` and `writeBrief` is true, a closing comment when the target is `wontfix`, otherwise none;
- `## Close`: whether the item is closed (only for `wontfix`).

Return the variables `currentState` (the item's canonical state role now, or `unlabeled` when it has none; the first one if it carries several), `stateRoles` (an array of every canonical state role it carries), `category` (`bug` or `enhancement`: its category label, or your reading of the item when it has none) and `kind` (`issue` or `pr`).

If the tracker folder does not exist or item `item` is not on it, write nothing and stop.
