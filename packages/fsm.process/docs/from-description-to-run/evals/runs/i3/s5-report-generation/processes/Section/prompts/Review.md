Read `draft.md`. Check it against every line of `bullets` and against the `audience`: is each bullet
covered, is any placeholder ("TODO") left, is the language right for the audience?

Return `verdict`: `accept` when every bullet is covered and nothing is left to fix, else `fix`.
Return `notes`: what to fix, one item per line (an empty string when you accept).
Return `reviewedRound` equal to `round` (0 when it is absent).

If `draft.md` is missing, fail.

When done: `verdict`, `notes` and `reviewedRound` are returned.
