Read the variables `title`, `subject`, `audience`, `question`, `heading` and `bullets` with `read_data`: you write the section `heading` of the report `title`, answering `question` for `audience`, saying what each bullet point announces, in their order.

- When the reviewer sent the draft back, read `section.md` and the variable `notes` (what to fix, one per line) and fix every note, keeping the rest.
- When `previous` is not empty, the section is being redone after the requester asked for changes: start from `previous` and apply `changeRequest`, keeping the rest.

Write `section.md` (read it first if it exists: `Write` refuses to replace a file it has not read): the section's text in paragraphs, lists or `###` sub-headings; no line starting with `#` or `##` (the report adds the section's heading). State only what you can support from the subject's common knowledge and the inputs; mark anything else as an assumption.
