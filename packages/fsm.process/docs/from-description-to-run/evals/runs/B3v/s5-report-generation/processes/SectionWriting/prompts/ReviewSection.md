Review one section of the report, in `section.md`. It is headed `heading`, answers `question` and is
written for `audience`.

1. Read `section.md` and the inputs.
2. Check it against its bullet points: the text says what each of `points` announces.
3. Check it against the audience: `audience` can follow it and finds it useful.
4. When `change` is not empty, check that the text makes the change the requester asked for.

Return:
- `verdict`: `accept` when the section passes, `fix` when something must change;
- `notes`: with `fix`, a list with one note per thing to fix, each saying what is wrong and what
  would settle it; with `accept`, an empty list.

Ask only for fixes these checks call for, not for matters of taste. The heading is added when the
report is assembled, so its absence is no fault. Do not change `section.md`.
