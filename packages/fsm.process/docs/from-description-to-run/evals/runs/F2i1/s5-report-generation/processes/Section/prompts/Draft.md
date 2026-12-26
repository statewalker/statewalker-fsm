Write the section's text to `section.md`, in Markdown, answering `question` for the report's audience.
Say every point of `bullets`, in their order.

- `section.md` does not hold the section's heading (it is added later) and does not open with a
  heading; sub-headings, if any, are of level 3 (`###`) or lower.
- When `previous` is not empty, the requester sent the section back: start from that text (without its
  heading line), make the change `change` asks for, and keep the rest.
- When `notes` is given, the reviewer checked `section.md`: read it, fix every note, keep the rest, and
  write it again.
- State only what you know or the inputs say; mark an assumption as one.

Return the variable `event`: `drafted` once `section.md` is written.
