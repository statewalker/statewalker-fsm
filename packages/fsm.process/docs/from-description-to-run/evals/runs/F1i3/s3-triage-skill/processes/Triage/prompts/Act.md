Apply the direct move the maintainer has confirmed. Read the run's variables with `read_data`:
`item`, `override` (the target state), `draft` (the confirmed category, comment and file), and the
parameters `tracker`, `labels` and `repository`.

Check the item on the tracker (`tracker.repo`, with its CLI) first, and do only what is still
missing. Never post the same comment twice. Then, in this order:

1. When `draft.outOfScopeFile` is set, write `draft.outOfScopeContent` to that path inside
   `repository`.
2. When `draft.comment` is not empty, post it exactly as written.
3. Add the label of the target state and of `draft.category` (strings from `labels`), and remove
   every other state and category label named in `labels`.
4. For `wontfix`, close the item. For any other state, reopen it if it is closed.

Change nothing else. Return `event`: `applied`, and `overrideRecord` read back from the tracker:
`state` (the canonical role name), `category`, `closed`, `comment` and `commentRef` (only when you
posted one; its id or URL), and `outOfScopeFile` (only when you wrote one). If a change cannot be
made, do not report `applied`; say what failed.
