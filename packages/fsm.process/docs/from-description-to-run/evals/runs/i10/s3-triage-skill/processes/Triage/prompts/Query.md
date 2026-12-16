Answer the maintainer's question in `request` from the issue tracker (`node <tracker>/tracker.mjs`:
`config`, `list [--label <label>] [--unlabeled]`, `show <n>`; `labels` maps canonical roles to the
tracker's label strings, `role=label` per line).

Write `answer.md`: a first line with the count, then one line per matching item, oldest first,
`- [issue] #<n> <title> (<created>)` (`[PR]` for a pull request). Change nothing in the tracker.
If the tracker cannot be read, write nothing.
