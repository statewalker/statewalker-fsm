Write one section of the report: the one headed `heading`, which answers `question` for `audience`.

1. Read the inputs, and `section.md` when it exists.
2. Decide what this visit is:
   - `notes` holds entries: the reviewer sent back the text in `section.md`. Fix every note and keep
     the rest.
   - `notes` is absent and `change` is not empty: the requester asked for that change to `previous`,
     the section's earlier text. Make the change and keep the rest.
   - neither: write the first draft.
3. Write `section.md`: Markdown that says what each of `points` announces, at the level of
   `audience`.

Write only this section; the report's other sections have their own writers. Leave out the section's
heading, which is added when the report is assembled. Subheadings start at level 3 (`###`), and code
goes in ``` fences. Do not invent sources or figures: say plainly what is an assumption.

Return the variable `event`: `drafted`, once `section.md` is written.
