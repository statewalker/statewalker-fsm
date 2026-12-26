Read the variables `repo` and `fixedPoint` with `read_data`. Only read the repository: change nothing in it. Take the fixed point exactly as given, and quote it in every command.

1. Run `git -C "<repo>" rev-parse "<fixedPoint>"`. It resolves when git prints a commit's full SHA. When it does not, the event is `badRef`: stop there.
2. Run `git -C "<repo>" diff --name-only "<fixedPoint>...HEAD"` (three dots: the comparison is against the merge-base). When it prints nothing, the event is `emptyDiff`: stop there.
3. Run `git -C "<repo>" log "<fixedPoint>..HEAD" --oneline` (two dots).

Return the variables:

- `event`: `pinned`, `badRef` or `emptyDiff`.
- `resolvedTo`: the bare SHA of step 1; `""` for `badRef`.
- `changedFiles`: the list of files of step 2; `[]` for `badRef` and `emptyDiff`.
- `diffCommand`: `git -C "<repo>" diff "<fixedPoint>...HEAD"` with both values filled in, ready to run from any folder; `""` for `badRef`.
- `commits`: the list of lines of step 3, as printed; `[]` for `badRef` and `emptyDiff`.

When `repo` is not a git repository you can read, submit nothing.
