Read the file at `specPathAsked` in the git repository at `repo`.

If it exists and reads as a spec (text describing what the change must do), copy its full text to
`spec.md` and set `specRead` to `ok`. If it does not exist or is not readable text, set `specRead`
to `unreadable` and write no `spec.md`.

Always set `readRound` to the value of `specRound`.

When done: `specRead` and `readRound` are set; with `ok`, `spec.md` holds the spec.
