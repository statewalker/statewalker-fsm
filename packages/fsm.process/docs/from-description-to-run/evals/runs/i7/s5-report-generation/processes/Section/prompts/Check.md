Review `section.md`, the body of the section `heading` of a technical report, against its bullet
points (`bullets`) and the audience (`audience`): it must say each bullet point, at a level this
audience follows. When `requestComments` is not empty, the section must also meet that change request.

Return:

- `verdict`: `accept` when nothing needs fixing, else `fix`;
- `fixes`: when `fix`, what to fix, one item per line, no numbering; when `accept`, an empty string;
- `checkedAttempt` equal to `checkAttempt`.

Do not change `section.md`.
