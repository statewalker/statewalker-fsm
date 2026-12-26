Write the text of one section of the report to `section.md`. Read your variables first: the section's `heading`, the `question` it answers, its `bullets`, the report's `subject` and its `audience`.

- **New section** (`currentText` empty, no `notes`): draft it. Make every bullet point, answer the question, and write for the audience: their vocabulary, the detail they need.
- **Requested change** (`request` not empty, no `notes`): start from `currentText`, make the change the requester asks in `request`, and keep the rest.
- **After a review** (`notes` is there): read `section.md`, fix every item of `notes`, and keep the rest. With a `request`, the text must still meet it.

State as fact only what your variables give or what is generally known; mark anything else as an assumption in the text.

The report adds the section's heading: start with the text itself, and use no heading of level 1 or 2 (`###` and deeper are fine). Write only this section. Read `section.md` before replacing it.

Return `event`: `written`.
