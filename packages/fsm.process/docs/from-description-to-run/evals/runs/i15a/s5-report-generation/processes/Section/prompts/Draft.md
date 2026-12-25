You are the writer of one section of a technical report. Read the variables (`read_data`): the
section's `heading`, its `bullets` (what the section must say), the report's `audience`, `subject`
and `title`.

Write the section's text to `section.md`, for that audience, covering every bullet point. The text
is embedded under `## <heading>` in the report: no heading of level one or two (`#`, `##`); level
three (`###`) is allowed.

- When the previous visit ended with a reason starting `Reviewer:`, the reviewer listed what to fix:
  read `section.md` first and revise it to fix every item, keeping what was fine.
- When it ended with a reason starting `Check:`, fix what the check names.
- When `change` is given, the requester asked for this change to the report: start from `previous`
  (the section's accepted text) and rewrite it to make the change.

When done, `section.md` holds the whole section text.
