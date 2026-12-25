Read the variables `subject`, `audience`, `heading` and `bullets` (one bullet point per line) with `read_data`, and `previous` and `changes` when they are set: the text the requester saw and what they asked to change in it.

Write `draft.md`: the text of the section headed `heading` of a technical report on `subject`, saying what each bullet point promises, for `audience`. State only what you can support from these inputs and general knowledge of the subject; mark anything else as an assumption. No `#` or `##` headings (the section's heading is added above it); `###` subheadings are allowed.

If `draft.md` exists, read it first (`Write` refuses to replace a file it has not read) and revise it: after the reviewer's notes, fix what they list; with `previous` and `changes`, start from `previous` and apply the changes. The revised text must differ from the one it replaces.
