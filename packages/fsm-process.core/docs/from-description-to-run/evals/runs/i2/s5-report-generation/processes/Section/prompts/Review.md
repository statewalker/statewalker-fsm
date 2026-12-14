Read `section.md`. Check it against each point of `bullets` (is it covered, correctly?) and against
`audience` (the right depth and vocabulary for them).

- Nothing to fix: `verdict` is `accept`, `notes` is empty.
- Otherwise: `verdict` is `fix`, `notes` lists each fix, one per line, concrete enough for the
  writer to act on.

When done: `verdict` and `notes` are set and `reviewedRound` is the value of `fixes` (0 when
`fixes` is absent).
