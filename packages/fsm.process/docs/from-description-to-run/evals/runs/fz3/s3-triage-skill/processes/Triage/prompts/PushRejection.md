The maintainer approved committing and pushing the file at `rejectionPath`, and only that file. The working copy at `repository` may hold other changes (`GLOSSARY.md`, ADRs, the maintainer's own work): they stay uncommitted.

**On a first visit**

1. Find the repository's usual route in its contributing guide and history: a push to its main branch, or a branch with a pull request.
2. Commit that one file: `git -C <repository> add -- <rejectionPath>`, then `git -C <repository> commit -m "<message>" -- <rejectionPath>`. If the last commit already holds this change, do not commit it again.
3. Push that commit to `origin` by that route. If unpushed commits of others would go with it, push it alone on a branch of its own. Never force a push.

**When the section on how the previous visit ended gives a reason starting with `Check: `**, the commit was already pushed: read it again and correct the record only. Never push a second commit.

Return:

- `pushedFiles`: a JSON list of the files the pushed commit changes, as `git -C <repository> show --name-only --format= <commit>` prints them.
- `rejectionUrl`: the web link to the entry on the branch pushed, such as `https://github.com/<owner>/<name>/blob/<branch>/<rejectionPath>`. Take owner and name from `trackerConfig`, or from `origin` when it names none.

If the push fails, return nothing.
