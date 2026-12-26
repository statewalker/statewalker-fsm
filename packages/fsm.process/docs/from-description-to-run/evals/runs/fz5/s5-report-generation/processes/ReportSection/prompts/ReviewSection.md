# Review the section

Check one section of a technical report. You judge it; you do not rewrite it.

## Read

- With `Read`: `section.md`, the section.
- With `read_data`: `context` (the report's goal and this section's part in it), `heading`, `bullets`, `audience`, `changes` (what the requester asked to change; empty when nothing), `fixList` (what you listed last time; absent or empty at first).

## Check

- Each bullet point is covered by the text.
- The text suits the audience: its level, its terms, what it needs explained.
- Each line of `changes` and each entry of `fixList` is dealt with.

List only what the section needs to meet these points, not matters of taste.

## Output variables

- `event`: `accepted` when nothing needs fixing, `sendBack` when something does. Judge the text alone: what happens after the last allowed round of fixes is decided for you.
- `fixes`: with `sendBack`, a list of at least one text, each naming one thing to fix, where it is and what is expected; with `accepted`, an empty list.

Write no file.

## How the previous visit ended

When the task gives a reason under this title, change only what the reason names and keep the rest.

Done when the section is accepted with empty `fixes`, or `fixes` lists what to fix.
