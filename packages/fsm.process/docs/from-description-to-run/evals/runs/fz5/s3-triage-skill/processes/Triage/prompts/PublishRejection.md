The maintainer approved publishing one file. Read `itemRef`, `outOfScopeFile`, `publishBranch`, `checkout` and `repository` with `read_data`.

1. Put `outOfScopeFile` in a commit of its own on top of the remote's `publishBranch`. The checkout may be on another branch or hold other uncommitted changes (the glossary, ADRs): leave those as they are. A temporary `git worktree` on the fetched branch, with that one file copied in, keeps them apart; remove it at the end.
2. Push it to `publishBranch`. Never force, and push to no other branch. When the push is refused, do not work around the refusal: report it.
3. Fetch, and read back the pushed commit.

Return:

- `changedFiles`: the files the pushed commit changes, exactly `outOfScopeFile`
- `pushedBranch`: the remote branch that holds it
- `event`: `published`

## When you are sent back

If this prompt has a section "How the previous visit ended", change only what its reason names and keep the rest. If the commit is already on the remote branch, do not push another one for the same content.

Done when the remote's `publishBranch` holds the file, in a commit that changes nothing else.
