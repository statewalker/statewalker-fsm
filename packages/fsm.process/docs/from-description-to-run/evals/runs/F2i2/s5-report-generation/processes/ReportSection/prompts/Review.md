Read `section.md`, the text of the report section titled `heading`, and check only this:

- it says everything in `points`;
- it suits the readers named in `audience`;
- when `changes` is not empty, the changes it asks for were made.

Ask for nothing else: no matter of taste, no new content. The missing heading is not a fault (it is
added later). Do not change the file.

Return the variables:

- `event`: `accepted` when all of this holds, else `fix`;
- `notes`: a list of strings, one fix each, as one plain sentence saying what to change and where,
  without a bullet or number; `[]` when accepted.
