Read the variables `request` and `fixedPoint` with `read_data`.

Whatever the user said is the fixed point: a commit SHA, a branch name, a tag, `main`, `HEAD~5`,
etc.

- When `fixedPoint` is not empty, that is what the user said: return it unchanged as
  `pinnedFixedPoint`.
- Otherwise, look in `request` for the fixed point the user named. Copy it exactly as written
  there. Do not rewrite it, resolve it or check it against the repository: a later step does that.
- When the user named none, do not guess one (no `main` by default).

Return `event`:

- `specified`, with `pinnedFixedPoint`, when the user said a fixed point;
- `unspecified`, without `pinnedFixedPoint`, when the user said none.

Done when `pinnedFixedPoint` holds the fixed point as the user said it, or `event` is
`unspecified`.
