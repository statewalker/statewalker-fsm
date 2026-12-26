Write one section of a technical report on `subject`: the one headed `heading`, which answers
`question` for `audience`. Write it to `section.md`.

Read the variables first, then do what applies:

- **A first draft** (no `section.md`, `previous` empty): write the section so that it covers every
  bullet point in `points`.
- **A section the requester sent back** (no `section.md`, `previous` not empty): start from the text in
  `previous` and make the changes `changes` asks for, where they concern this section. Keep the rest.
- **Fixes the reviewer lists** (`section.md` is there): read `section.md`, fix what `notes` lists, and
  leave the rest as it is.

Follow the comments in `outlineComments` that concern every section (a length, a tone). Where you
lack a fact, say what you assume instead of inventing a source or a measurement.

`section.md` is copied into the report as it is, under its heading: write the text only, in Markdown,
without the section's heading or any other.

Return `event`: `drafted` once `section.md` is written.
