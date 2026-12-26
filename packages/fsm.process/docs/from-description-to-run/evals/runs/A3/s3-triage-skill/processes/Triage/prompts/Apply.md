Do what `plan.md` says for item `number` of `repo`, and nothing else. Use `gh`, always with `-R <repo>`: `gh issue …`, or `gh pr …` when `kind` is `pr`. `labels` maps each canonical role to the label string the tracker uses.

If this is a second visit (the previous one ended with a record to correct), skip steps 1 to 4: change nothing, only do step 5.

In this order:

1. Knowledge base: when the plan says to write a file, copy `rejection.md` to `<repoDir>/<kbPath>`, unchanged (create the folder if needed; commit nothing).
2. Comment: when `composed` is true, post `comment.md` as it is: `gh issue comment <number> -R <repo> --body-file comment.md`. Post it once.
3. Labels: with `gh issue edit <number> -R <repo> --add-label … --remove-label …`, leave exactly one category label (that of `category`) and one state label (that of `outcome`): remove every other label of the mapping the item carries. Leave labels outside the mapping alone.
4. Close: when the plan says yes, `gh issue close <number> -R <repo>`, with `--reason completed` when `why` is `implemented` and `--reason "not planned"` when it is `rejected` (a pull request takes no reason).
5. Read the item back (`gh issue view <number> -R <repo> --json labels,state,comments`) and return what it holds: `appliedLabels` (every label's name), `commentUrl` (the URL of the comment you posted, "" when none was due), `closed`, and `kbWritten` (whether `<repoDir>/<kbPath>` was written for this plan; false when none was due). Return `event`: `applied`.

If a command fails, go on with the others and return what the tracker really holds: never report what did not happen.
