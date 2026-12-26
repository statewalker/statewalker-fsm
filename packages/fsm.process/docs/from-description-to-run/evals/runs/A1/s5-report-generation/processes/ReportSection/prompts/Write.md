Write one section of a technical report on `subject`: the section `heading`, answering `question`,
for `audience`.

Read the input variables, then:

- **First draft** (`previous` is empty, no `section.md` yet): write the section so that it makes
  every bullet point of `points`, at the level of the audience.
- **The requester asked for changes** (`previous` holds the section's earlier text, and there is no
  `section.md` yet): start from `previous` and make the changes of `request` that concern this
  section; `request` may also speak of other sections, which are not yours. Keep the rest.
- **The reviewer listed fixes** (`section.md` exists and `notes` holds the fixes): read
  `section.md`, change what the notes name, and keep the rest.

When `outlineComments` is shown above (the requester's comments on the outline), follow what it says
of the sections' text.

Mark what you assume, and what you could not check, as such in the text.

Write the section's text to `section.md` in Markdown. Leave out the section's own heading: it is
added when the sections are joined. Sub-headings, if you need any, start at `###`.
