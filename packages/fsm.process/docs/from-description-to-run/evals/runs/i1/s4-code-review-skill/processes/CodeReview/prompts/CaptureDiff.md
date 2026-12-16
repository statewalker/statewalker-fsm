Run, in the repository under review:

1. `git rev-parse <fixedPoint>`. If it fails, set `resolved` to false, `diffCommand` and `commits` to empty strings and `diffEmpty` to false, and stop.
2. Set `diffCommand` to `git diff <fixedPoint>...HEAD` (three dots: the comparison is against the merge-base).
3. Set `commits` to the output of `git log <fixedPoint>..HEAD --oneline`.
4. Run the diff command once and set `diffEmpty` to true when it prints nothing.

When done, all four outputs are set.
