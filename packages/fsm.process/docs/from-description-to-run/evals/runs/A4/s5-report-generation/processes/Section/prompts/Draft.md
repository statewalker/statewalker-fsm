Write one section of a technical report on `subject`: the one headed `heading`, which answers
`question`. Other writers write the other sections at the same time: keep to yours.

Say every bullet point in `points`, in words that suit `audience`. Follow the comments in
`outlineComments` where they concern this section. State as fact only what your inputs hold or what is
common knowledge in the field; mark anything else as an assumption.

What to start from:

- When the previous visit ended with the reviewer's fixes (also in `fixes`): Read `section.md`, make
  each fix listed, and leave the rest as it is.
- Else, when `changes` is not empty: the requester read the finished report and wants this section
  changed. Start from `previous`, the section as it stands, and make the changes that concern it.
- Else write a first draft.

Write the text to `section.md`, in Markdown, without the section's heading (the report adds it): start
with text, and use `###` for parts inside the section, never `#` or `##`.

Return the variable `event`: `drafted`, once `section.md` is written.
