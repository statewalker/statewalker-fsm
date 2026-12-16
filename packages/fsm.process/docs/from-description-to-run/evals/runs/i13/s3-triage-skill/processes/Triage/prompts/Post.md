Apply `plan.md` to item `issueRef` in the issue tracker (the `tracker` command, `tracker help`), doing
exactly the operations in `ops`:

- `label`: add and remove the labels `plan.md` lists, in one `tracker label <n> --add … --remove …` call;
- `comment`: post `comment.md` unchanged with `tracker comment <n> --body-file <path of comment.md>`;
- `close`: `tracker close <n>`;
- `outOfScope`: write `out-of-scope.md` unchanged into the repository at `repo` as
  `.out-of-scope/<outOfScopeSlug>.md` and commit it there with the message
  `out-of-scope: <outOfScopeSlug>`.

Post nothing else. If an operation fails, do not retry it more than once; go on with the others.

When done, write `posted.md` with one line per operation done and its result, and return `posted`
through `submit_outputs`: a JSON array of the operations actually done (`["label", "comment"]`).
