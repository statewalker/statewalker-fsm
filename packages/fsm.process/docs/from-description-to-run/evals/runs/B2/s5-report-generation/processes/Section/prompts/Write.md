Write one section of the report `title` on `subject`, for `audience`: the section `heading`, which answers `question` and says what `points` lists. Other writers write the other sections.

Write it to `section.md`, in Markdown:

- First draft: cover every bullet point in terms the audience can follow. State as fact only what you know, and mark an assumption as one.
- When `previous` holds text, the requester sent the section back: start from `previous` and make the changes in `changes` that concern this section.
- When `notes` lists what the reviewer asks to fix, read `section.md` first, then fix each note and keep the rest.

`section.md` holds the text only: no heading of the section itself (it is added later), and any heading inside it at level 3 (`###`) or below.

Return `event`: `written`.
