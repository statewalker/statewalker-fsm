Apply `outcome` to item `target` on the tracker, the folder named by `tracker` (`issues/<number>.json`), and to the codebase folder named by `repo`:

1. Labels: the item ends with exactly one category role and one state role, `outcome.category` and `outcome.state`, written as the tracker's strings from `labels` (role → label string). Remove any other category or state label; keep unrelated labels.
2. When `comment.md` exists, append it verbatim as a comment `{ "author": "triage", "created": <today>, "body": <comment.md> }`.
3. When `outcome.close` is true, set `"state": "closed"`.
4. When `out-of-scope.md` exists, copy it to `composed.outOfScopePath` in the repo folder.

Return `published` as `{ "number", "labels": [<label strings set>], "commented", "closed", "outOfScope"? }`.
