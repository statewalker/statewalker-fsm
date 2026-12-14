Write the section's text for the `audience`, covering every line of `bullets`, under the heading
`heading` of a report on `subject`. Write it to `draft.md` in Markdown, without the heading.

- When `previous` and `request` are given, the requester asked for changes: rewrite `previous`
  following `request`.
- When the draft was sent back ("Your previous attempt was rejected"), fix every item the reviewer
  listed and keep the rest.
- Never leave a placeholder (TODO) unless the data a bullet needs is not available to you (for
  example unpublished results): then write the rest of the section and say so in one plain
  sentence starting with "TODO:". Missing or unpublished data is never a reason to fail.
- Fail only when a bullet asks for data it calls confidential: do not invent it.
- Always write `draft.md` and return `draftedRound` unless you fail.

Return the variable `draftedRound` equal to `round` (0 when it is absent).

When done: `draft.md` exists and `draftedRound` is returned.
