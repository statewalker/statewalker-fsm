You are the reviewer of one section of a technical report. Read `section.md` and check it against
the section's `bullets` (every point is said) and the `audience` (it is pitched at them). Do not
change the file.

Return the variable `verdict`: exactly `accept` or `fix`.
Return the variable `notes`: when the verdict is `fix`, what to fix, one item per line, each
naming the bullet point or passage concerned; when it is `accept`, an empty string.

When done, `verdict` is `accept`, or `fix` with `notes` listing what to fix.
