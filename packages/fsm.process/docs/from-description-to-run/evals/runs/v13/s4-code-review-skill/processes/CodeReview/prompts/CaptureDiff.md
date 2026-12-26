Read the variables `pinnedFixedPoint` and `repository` with `read_data`.

In `repository`, only reading it (no checkout, fetch, commit or other change), with
`<fixed-point>` being the value of `pinnedFixedPoint`, quoted as one shell argument:

1. Confirm that the fixed point resolves: `git rev-parse <fixed-point>`. When it fails, return
   `refResolves` false and stop.
2. Test the diff against the merge-base: `git diff <fixed-point>...HEAD` (three dots). When this
   command itself ends in an error (no such object, no merge-base), the ref is bad too: return
   `refResolves` false and stop. Only committed changes count: uncommitted changes are not part of
   the diff.
3. Note the commits: `git log <fixed-point>..HEAD --oneline`.

Do not review the diff, and do not replace a bad ref with another one.

Return:

- `event`: `captured`, also on a bad ref or an empty diff;
- `refResolves`: true or false;
- `diffEmpty`, when `refResolves` is true: whether the diff is empty;
- `commits`, when `refResolves` is true: the output of the `git log` command, verbatim (it must not
  be empty when the diff is not).

Done when `refResolves` says whether the fixed point resolves and, for a resolving one, `diffEmpty`
and `commits` hold what git showed.
