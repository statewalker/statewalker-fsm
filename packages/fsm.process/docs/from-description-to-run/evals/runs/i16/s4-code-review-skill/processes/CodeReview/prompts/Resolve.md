Read the variables `repo` (the repository's absolute path) and `fixedPoint` with `read_data`. Run every git command with `git -C <repo>`; change nothing in the repository.

1. Confirm the fixed point resolves: `git -C <repo> rev-parse --verify <fixedPoint>^{commit}`. If it does not, return `pinStatus` `badRef` and stop.
2. Capture the diff, three-dot so it is against the merge-base: `git -C <repo> diff --name-only <fixedPoint>...HEAD`. If it lists no file, return `pinStatus` `emptyDiff` and stop.
3. Note the commits: `git -C <repo> log <fixedPoint>..HEAD --oneline`.

Return the variables:
- `pinStatus`: the bare word `ok`, `badRef` or `emptyDiff`;
- on `ok`, `baseSha`: the bare 40-character hex sha step 1 printed;
- on `ok`, `commits`: the output of step 3 as printed, one commit per line;
- on `ok`, `changedFiles`: a JSON array of the paths step 2 printed.

If `repo` is not a git repository or cannot be read, return nothing.
