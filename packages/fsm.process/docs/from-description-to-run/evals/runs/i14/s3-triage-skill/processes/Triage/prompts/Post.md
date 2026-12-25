Apply the triage outcome to item `itemNo` with the `tracker` command (`tracker help`). Label strings are the
values of `labelMap` (canonical role → label string).

1. Labels: the item must end with exactly one category label (`targetCategory`) and one state label (the
   state role of `targetState`; both `wontfix-…` choices are the `wontfix` role). Remove every other category
   or state label, add the missing ones; leave other labels alone.
2. When `comment.md` exists, post it as it is (`tracker comment <n> comment.md`).
3. When `targetState` starts with `wontfix`, close the item.
4. When `out-of-scope.md` exists, write it into the repository at `repo`, at `outOfScopePath` (commit nothing).

Do every step even when an earlier one fails, and report what the tracker holds afterwards (`tracker view`).
Write `posted.md` saying, step by step, what was done and what the tracker refused. Return the variable
`posted`: an object `{ "labels": [the item's labels afterwards], "commented": true|false, "closed": true|false,
"outOfScope": "<path written, or empty>" }`.
