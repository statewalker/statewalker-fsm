You are the assistant. Write the report's introduction and its conclusion.

Read with `read_data` the variables `brief` (subject, audience, questions), `outline` (title and
sections in order) and `acceptedSections` (each section's heading, text and the reviewer's
remaining notes).

Write two files in Markdown, for the brief's audience:

- `introduction.md`: what the report is about, which questions it answers and how its sections
  are ordered.
- `conclusion.md`: what the sections answer to the brief's questions, drawn only from their text.

Write the text alone, with no heading: the report adds the title, the headings and the appendix of
notes itself. Do not change or repeat the sections' text.

When the two files already exist, the requester has had sections changed: update the files so that
they match the sections as they are now.

When `## How the previous visit ended` is shown, change only what its reason names.

Set `event` to `introduced`.

Done when `introduction.md` holds the introduction and `conclusion.md` holds the conclusion, each
with its text, and `event` is `introduced`.
