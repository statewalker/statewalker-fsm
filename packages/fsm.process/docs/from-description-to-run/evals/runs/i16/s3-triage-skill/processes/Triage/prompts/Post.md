Read the variables `plan`, `target`, `targetState`, `outOfScopeSlug`, `config` and `repo` with `read_data`, and `comment.md` and `out-of-scope.md` when you have them. Apply the plan, naming the project with `-R` in every tracker command as the config says, mapping canonical roles to label strings through the config's table:

1. Set the labels: add the plan's `add`, remove its `remove`.
2. Post `comment.md` as it is (`comment <n> --body-file comment.md`) when the plan says `comment`.
3. For a rejected enhancement, write `out-of-scope.md` to `<repo>/.out-of-scope/<outOfScopeSlug>.md`.
4. Close the item when the plan says `close`.

If the last visit ended with a check's reason, do not act again: re-read the item (`view <n> --json`) and the repository and fix the record only.

Return the variable `posted`, read back from the tracker and the repository: JSON `{ "roles": [<canonical roles the item carries now>], "commentId": "<the posted comment's id, when posted>", "closed": <true|false>, "outOfScopeFile": "<the .out-of-scope path written, when written>" }`.
