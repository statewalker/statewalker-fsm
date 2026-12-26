# Outline

Propose the outline of a technical report from the requester's brief.

## Read

- With `read_data`: `subject`, `audience`, `questions` (the questions the report must answer, in order), `outlineComments` (what the requester asks to change; empty on the first proposal).
- With `Read`, when it exists: `outline.md`, the outline the requester sent back.

## Do

1. Choose a title for the report.
2. Plan exactly one section per question, in the order that serves the audience best. Give each section a heading, and two or three bullet points saying what it will say. Do not name a section Introduction, Conclusion or Appendix: these are added later.
3. When `outlineComments` is not empty, revise the existing outline so that every comment is followed. Keep what the comments do not touch.

## Write

`outline.md`, in Markdown:

- `# <title>`;
- for each section, the line `## <heading>`, then its bullet points, one `- ` line each.

Wording in the file and in the variables below must be the same.

## Output variables

- `event`: `outlined`.
- `title`: the report's title.
- `sections`: the sections in the order of the file, each `{ "id", "question", "heading", "bullets" }`: `id` the section's number as a string (`"1"`, `"2"`, …), each used once; `question` the question it answers, copied from `questions`; `heading` without the `##`; `bullets` a list of two or three texts.

## How the previous visit ended

When the task gives a reason under this title, change only what the reason names and keep the rest.

Done when `outline.md` holds a title and one section per question of the brief, each with a heading and two or three bullet points, and, when the requester sent it back, it follows `outlineComments`.
