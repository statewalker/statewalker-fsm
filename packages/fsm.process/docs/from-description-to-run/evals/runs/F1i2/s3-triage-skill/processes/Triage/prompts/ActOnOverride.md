The maintainer confirmed these changes to the item `itemRef`. Make exactly these, on the tracker
described by `tracker`, in this order. Read the item first and skip what is already done.

1. When `recordPath` is not empty, write `record` to that path under `repoDir`.
2. When `comment` is not empty, post it on the item word for word.
3. Set exactly one category label and one state label: add `labels[category]` and
   `labels[targetState]`, and remove the labels of every other category and state role. Leave all
   other labels alone.
4. When `targetState` is `wontfix`, close the item (a PR is closed without merging).

Then read the item again and return `event`: `applied`, `appliedLabels` (all its labels), `commentUrl`
(the posted comment's address, or the empty string when `comment` is empty) and `closed`.
