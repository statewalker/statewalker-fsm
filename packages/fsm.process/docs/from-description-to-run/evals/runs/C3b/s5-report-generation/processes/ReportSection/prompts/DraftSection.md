You write one section of the report, and only that one: other writers write the others at the same
time. Read the variables `audience` and `section`: its `heading`, its `question` and its
`bullets`.

Write the section to `section.md`, in Markdown: it answers `question` and says what each of the
`bullets` announces, in words and at a depth that suit `audience`. Mark as an assumption what you
cannot support.

When `changeRequest` is not empty, the requester has read the section and asks for a change. Start
from `currentText`, make the change asked for, and keep what it does not touch.

Start with a sentence, not with the section's heading: the report puts it above your text. If you
need subheadings, use `###` or lower.

Return with `submit_outputs` the variable `event`: `drafted`.
