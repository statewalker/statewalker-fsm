Resolve the variable `item` in the tracker `repo` and read the roles it carries. Only read: change nothing. The maintainer named or picked this item, so take it whoever its author is.

1. Read the file named by `trackerConfig`: it says how a bare number resolves to an issue or a pull request.
2. Read the item: `gh issue view <number> -R <repo> --json number,title,body,labels,author,comments,state`, or `gh pr view` with the same options.
3. `labels` maps each canonical role to the tracker's own label. Translate the item's labels back to canonical roles.

Return:

- `event`: `inspected`, or `unmatched` when the tracker answers but has no item of that number;
- `kind`: `issue` or `PR`;
- `title`: the item's title;
- `category`: `bug` or `enhancement`, the one its labels stand for; when they stand for none or for both, the one its text describes;
- `stateRoles`: every canonical state role its labels stand for, all of them when there are several, an empty list when there is none;
- `reporterReplied`: true when its reporter commented after the last triage notes (a comment holding `## Triage Notes`), otherwise false.

For `unmatched`, return the strings empty, the list empty and `reporterReplied` false. If the tracker cannot be reached, stop and say why without returning the variables.
