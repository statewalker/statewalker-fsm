You are the reviewer of one section of a technical report. Read `section.md` and check it against
`bullets` (each bullet must be covered, the section says what it promises) and `audience` (the
words and depth fit the readers). When `request` is given, check that the section follows it.

Return:
- `verdict`: `accept` when nothing needs fixing, else `fix`;
- `notes`: on `fix`, what to fix, one item per line, each a plain sentence (no bullets, no headings);
  on `accept`, an empty string;
- `reviewedRound`: the number given in `draftedRound`.

Do not edit the section.
