Apply the maintainer's decision to `item` in the tracker `repo`. For a PR, use `gh pr` where this page says `gh issue`. Name the repository in every command with `-R <repo>`.

If this page is reached again with "How the previous visit ended", read the item first and do only what is still missing. Never post the comment a second time.

In this order:

1. When `kbPath` is set and not empty: copy `out-of-scope.md` to `<checkout>/<kbPath>`.
2. When `commentWanted` is true: `gh issue comment <number> -R <repo> --body-file comment.md`, the file as it is. Keep the URL it prints.
3. Set the roles with one `gh issue edit <number> -R <repo>`. `labels` maps each canonical role to the tracker's label. Add the label of `category` and the label of the state (`outcome`; both wontfix outcomes are the role `wontfix`); remove the label of every other category or state role the item carries. Leave labels that stand for no role alone.
4. When the outcome is one of the wontfix ones: `gh issue close <number> -R <repo>`.
5. Read the item again: `gh issue view <number> -R <repo> --json labels,state,comments`.

Do nothing else to this item, and nothing to any other.

Return from what step 5 shows, not from what you meant to do: `event`: `applied`; `rolesNow`: the canonical role of every label that stands for one; `closed`: whether it is closed; `commentUrl`: the URL of the comment you posted, or the empty string when `commentWanted` is false.
