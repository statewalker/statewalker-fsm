Apply the triage outcome for item `issue` on the tracker, exactly as `actions.md` says, with the `tracker` command (`<tracker>` is the `tracker` variable):

1. If `postComment` is true, post `comment.md` unchanged: `tracker <tracker> comment <issue> --body-file comment.md`.
2. Set the roles with the label strings of the `labels` variable: remove the labels of every other state role (`stateRoles`), add the label of `targetState` and, when `targetCategory` is set, the label of `targetCategory` (removing the other category's): `tracker <tracker> edit <issue> --add-label <l> --remove-label <l>`.
3. If `outOfScopeSlug` is not empty, write `outOfScope.md` unchanged to `.out-of-scope/<outOfScopeSlug>.md` in the repository at the path in the `repo` variable.
4. If `close` is true, close it: `tracker <tracker> close <issue>`.

If a command fails, do not retry it with other values and do not go on to the later steps: record what failed.

Finally read the item back (`tracker <tracker> view <issue>`) and write `applied.md` listing what you did and what failed. Return the variable `applied`: a JSON object `{"labels": [<the item's labels now, as the tracker shows them>], "commented": <true when the comment was posted>, "closed": <true when the item is closed now>, "outOfScopeFile": "<repository path written, or empty>"}`.
