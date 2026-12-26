Read the variables `repo` and `baseRef`. Run git only as `git -C "<repo>" …`, and change nothing in the repository.

1. `git -C "<repo>" rev-parse --verify "<baseRef>^{commit}"`. If the repository is there but the fixed point does not resolve, return `event`: `badRef` and `gitError`: git's message on one line, and stop.
2. `git -C "<repo>" diff --name-only "<baseRef>...HEAD"` (three dots: against the merge-base). Count the files.
   - None: return `event`: `emptyDiff`, `resolvedCommit` (the bare 40-character id of step 1) and `filesChanged`: 0, and stop.
3. `git -C "<repo>" log "<baseRef>..HEAD" --oneline`.
   Return `event`: `captured`, `resolvedCommit`, `filesChanged`, and `commits`: a list of strings, one per line of the log, in its order.

When `repo` is not a git repository at all, return nothing.
