Write the text of one section of a technical report, titled `heading`, for the readers named in
`audience`.

1. If `section.md` exists, read it first: it is your last draft, to be revised.
2. Work from what is there:
   - no draft yet and `changes` empty: write the section from `heading`, `points` and `audience`,
     saying everything in `points`;
   - no draft yet and `changes` set: start from the text in `previous`, make the changes `changes`
     asks for, and keep the rest;
   - a draft and `notes`: apply every fix in `notes` to the draft and keep the rest, including the
     changes `changes` asked for.
   When a check sent the draft back, also correct what its reason names.
3. Write `section.md` on every round: the whole section in Markdown, not only what changed. Do not
   put the section's heading in it (it is added later); start with the text.

State only what the inputs support, and mark anything else as an assumption.

Return the variable `event`: `drafted`.
