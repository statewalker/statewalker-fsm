Read `item`, `plan`, `draft`, `labelMapping`, `tracker` and `repoPath` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Carry out exactly what was approved, in this order, and stop at the first step that fails, without a retry:
1. write `draft.outOfScopeText` to `<repoPath>/<draft.outOfScopePath>`, when it is not empty;
2. post `draft.comment` on the item, word for word, when it is not empty;
3. add `plan.addLabels` and remove `plan.removeLabels`, so that the item carries one state label and one category label, that of `plan.category`; reopen it when `plan.reopen` is true;
4. close the issue or PR when `plan.closes` is true; never merge a PR.

Return `report`: `done`, the steps carried out in order; `failed`, the step that failed and why, else empty.

Return the variable `event`, one of:

- `applied`: every approved step succeeded.
- `failed`: a step was refused or failed; stop there, without a retry.
