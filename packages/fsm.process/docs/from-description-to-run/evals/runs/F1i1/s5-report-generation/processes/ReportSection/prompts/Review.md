Review the section in `section.md`, headed `heading`, against two things: that it says what each of
`bullets` announces, and that it suits `audience`. Do not rewrite it.

When `changes` is not empty, the requester asked for them: do not ask to undo them.

Return the variable `verdict`: `accept` when nothing needs fixing, else `fix`.
Return the variable `fixes`: with `fix`, a list of what to fix, one sentence each, specific enough for
the writer to act on; with `accept`, an empty list.
