Read the variables `repo` and `fixedPoint` with `read_data`. `repo` is the path of the git repository under review; name it in every command (`git -C <repo> …`).

1. Confirm the fixed point resolves: `git -C <repo> rev-parse --verify --quiet "<fixedPoint>^{commit}"`. If it does not, return the variable `pinStatus` as `badRef` and nothing else.
2. Note the commits: `git -C <repo> log <fixedPoint>..HEAD --oneline`. Check the diff is non-empty: `git -C <repo> diff <fixedPoint>...HEAD --stat` (three dots: against the merge-base). If the diff is empty, return `pinStatus` as `emptyDiff` and nothing else.
3. Otherwise return:
   - `pinStatus`: `ok`
   - `base`: the full SHA the fixed point resolves to, a bare 40-character hex string
   - `commits`: the log lines, an array of strings, as git prints them
   - `diffCommand`: the diff command, captured once with the path and the fixed point written out: `git -C <repo> diff <fixedPoint>...HEAD`
   - `branch`: `git -C <repo> branch --show-current`, or `HEAD` when it prints nothing

If `repo` does not exist or is not a git repository, return nothing.
