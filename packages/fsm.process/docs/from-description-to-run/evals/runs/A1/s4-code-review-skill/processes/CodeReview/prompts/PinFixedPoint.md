Pin the fixed point of the review. The repository is at the path in `repo`, outside your working folder: name it in every command (`git -C "<repo>" …`). Only read it.

1. Check that `repo` is a git repository. If not, return `event` `notReviewable` and `problem` `noRepository`.
2. Resolve the fixed point: `git -C "<repo>" rev-parse --verify "<fixedPoint>^{commit}"`. If it does not resolve, return `notReviewable` and `badRef`. Do not guess another ref.
3. List the changed files: `git -C "<repo>" diff --name-only <fixedPoint>...HEAD` (three dots: the comparison is against the merge-base). If the list is empty, return `notReviewable` and `emptyDiff`.
4. List the commits: `git -C "<repo>" log <fixedPoint>..HEAD --oneline`.

With a diff to review, return:

- `event`: `pinned`, and `problem`: `none`;
- `commit`: the full 40-character SHA from step 2;
- `commits`: the lines of step 4, one string per commit, as printed;
- `changedFiles`: the paths of step 3.
