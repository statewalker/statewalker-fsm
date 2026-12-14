Review `section.md` against the section's `bullets` and its `audience`.

- Accept it when every bullet is covered with what the bullet promises, in words this audience
  understands. When `changes` is given, the section must also make those changes.
- Otherwise list what to fix: one fix per line, each naming the bullet or the passage and what to
  change. Do not rewrite the section yourself.

When done:
- `review.md`: the fixes, one per line, with no heading; or the single line `Accepted.`
- the variable `verdict` = `accept` or `fix`;
- the variable `checkedRound` = the value of `fixes`, or `0` when it is not given.
