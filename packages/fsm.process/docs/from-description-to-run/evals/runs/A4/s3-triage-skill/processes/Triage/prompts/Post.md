Apply the decided outcome to item `item` (`kind`: `gh issue …` for an issue, `gh pr …` for a pull request), in this order, naming the repository with `-R <tracker>` in every command:

1. When `kbPath` is not empty: write the content of `rejection.md` to `<repo>/<kbPath>`, creating the folder if needed. Do not commit it.
2. When `commented` is true: post `comment.md` as it is, once (`gh issue comment <item> -R <tracker> --body-file comment.md`). It prints the comment's address.
3. Labels: add `stateLabel` and `categoryLabel`, and remove each label of `dropLabels` the item carries (`gh issue edit <item> -R <tracker> --add-label … --remove-label …`).
4. When `role` is `wontfix`: close the item (`gh issue close <item> -R <tracker>`, with `--reason "not planned"` for an issue). For any other role, do not close it.
5. Read the item back (`gh issue view <item> -R <tracker> --json labels,state,comments`).

When this visit was sent back, do not repeat what was done: read the item back and correct what you return.

Return the variables, as read back:

- `event`: `applied` when all of it holds; `partlyApplied` when the tracker refused a part.
- `finalLabels`: every label the item carries.
- `commentUrl`: the address of the comment you posted, else empty.
- `closed`: whether the item is closed.
- `kbWritten`: `kbPath` when you wrote the entry, else empty.
- `missing`: for `partlyApplied`, what could not be applied and the tracker's reason; else empty.
