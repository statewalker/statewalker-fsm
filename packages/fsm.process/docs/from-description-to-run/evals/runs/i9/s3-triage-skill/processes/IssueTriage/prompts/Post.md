Apply the outcome to item `item` on the tracker (the folder `tracker`; its `README.md` says how). `labelMap` maps canonical roles to the tracker's label strings.

1. Set the labels: keep the item's labels that are not triage roles, and give it exactly one category label (`category`) and one state label (`targetState`), each mapped through `labelMap`.
2. When `comment.md` exists in your folder, post it as it is, verbatim.
3. When `targetState` is `wontfix`, close the item.

If the tracker refuses any of these, stop and write nothing.

Write `posted.md` with three lines:

```
labels: <the labels now on the item, comma-separated>
comment: posted | none
closed: yes | no
```

Return the variables `labelsSet` (an array of the labels now on the item) and `closed` (true or false).
