Write the text of one section of a technical report.

Read with `read_data` the variables `subject`, `audience`, `heading`, `points`, `current`,
`changes` and, when the reviewer sent the section back, `fixes`. Read `section.md` if it exists.

- **First draft** (`current` empty, no `section.md`): write the section so that it says what each
  bullet of `points` announces, for the `audience`.
- **Fixes listed** (`fixes` given): revise the text in `section.md` so that every item of `fixes`
  is dealt with. Change only what the items ask.
- **Changes asked** (`changes` not empty): start from `section.md` if it exists, else from
  `current`, and make the changes that concern this section. `changes` covers every section the
  requester named; leave what concerns only another section. Keep the rest of the text.

Write the result to `section.md` in Markdown. Do not start it with a heading: the report adds
`heading` itself. Sub-headings further down use `###`.

Return `event`: `drafted`.

## How the previous visit ended

When the check sent you back, change only what its reason names.

Done when `section.md` holds the section's text, starting with no heading.
