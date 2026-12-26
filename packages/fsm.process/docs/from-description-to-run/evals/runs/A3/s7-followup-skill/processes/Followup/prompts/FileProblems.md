File the problems found along the way. Each entry of `reports` and of `released` has a list `problems`: `{ repo, title, body }`.

For each problem, in its own repository's tracker:

1. Look for an open issue saying the same (`gh issue list -R <repo> --search …`, then read the candidates).
2. Found: file nothing. For a CI flake that also fails on `main` and skips a deploy, comment that on the issue found.
3. Not found: create the issue (`gh issue create -R <repo> --title … --body …`).

Return `filed`, one entry per problem: `repo`; `title`, copied word for word from the problem; `ref`, the new issue or the one it duplicates, as `owner/repo#n`; `duplicate`, whether it already existed. Return `event`: `problemsFiled`. When you were sent back, file nothing again: read the trackers and correct the list.
