# Draft the section

Write one section of a technical report, or revise it.

## Read

- With `read_data`: `context` (the report's goal and this section's part in it), `heading`, `bullets` (what the section must say), `audience`, `changes` (what the requester asks to change; empty when nothing), `previousText` (the section's text before those changes; empty at first), `fixList` (what the reviewer listed to fix; absent or empty at first).
- With `Read`, when it exists: `section.md`, the version the reviewer read.

## Do

- `fixList` has entries: revise `section.md` for each of them, and keep the rest.
- Else, `changes` is not empty: start from `previousText` and make each change asked (each line starts with the section's number).
- Else: draft the section from its bullet points.

In every case the text covers each bullet point, at the level and in the words of the audience. Stay within this section: the others have their own writers. Invent no figure and no source.

## Write

`section.md`: the line `## <heading>`, the heading exactly as given, then the text. Use `###` for any heading inside the section.

## Output variables

- `event`: `drafted`.

## How the previous visit ended

When the task gives a reason under this title, change only what the reason names and keep the rest.

Done when `section.md` holds, under the section's heading, a text covering each of its bullet points, revised for each entry of `fixList` and each line of `changes`.
