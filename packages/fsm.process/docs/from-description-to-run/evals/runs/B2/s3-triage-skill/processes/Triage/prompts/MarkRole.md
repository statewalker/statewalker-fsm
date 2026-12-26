On the repository `repo`, using the commands of the tracker config at `trackerConfig` and naming the repository in every command (`gh … -R <repo>` on GitHub), make `fromState` the only state role of `item`: add the label `labels` gives for it, and remove the labels of the four other state roles where the item has them. Leave its other labels, its category included, as they are. Post no comment and close nothing.

Then read the item back from the tracker and return `rolesNow`: the canonical state roles its labels now stand for, as a list, and `event`: `marked`.

When you are sent back, read the item again first; change a label only when the tracker still shows something else.
