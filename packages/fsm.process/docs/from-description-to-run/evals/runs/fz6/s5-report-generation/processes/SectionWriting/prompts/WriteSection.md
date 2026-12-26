Write one section of the report.

Read the variables (`read_data`): `section` (`heading`, `bullets`), `title`, `audience`, `change`, `previous`.

Write `section.md`: a Markdown heading `## <heading>` with the section's exact heading, then text that covers each bullet point for the audience.

- When `section.notes.json` exists with verdict `fix` (`Read` it), revise `section.md` to meet each note.
- When `change` is not empty, the requester asked for it: start from `previous` and meet each change. The reviewer's notes, if any, apply as well.

Return `event`: `written`.

## How the previous visit ended

When the previous visit was sent back by a check, change only what the reason names.

Done when `section.md` holds the section's heading with text covering each bullet point, meeting each fix and change asked.
