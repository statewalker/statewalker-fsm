Review one section of a technical report on `subject`: the text in `section.md`, headed `heading`
(the heading is added later, so its absence is no fault).

Read `section.md`, then check it against:

- its bullet points: the section says what each entry of `points` announces;
- the audience: `audience` can follow it and finds in it what they need;
- when `changes` is not empty, the changes the requester asked for, where they concern this section;
- the comments in `outlineComments` that concern every section.

Accept the section when it meets these. Ask for fixes only for a point it does not meet, not for a
matter of taste. Do not change `section.md`.

Return:

- `verdict`: `accept`, or `fix`.
- `notes`: with `fix`, what to fix, one note per item, one sentence on one line, each saying what is
  wrong and what would settle it; with `accept`, an empty list.
