Write the section `heading` of the report `title` on `subject`, for `audience`.

- Cover every line of `bullets`, in order, in plain paragraphs or a short list; nothing else.
- Do not invent facts you were not given: when a bullet asks for figures (measurements,
  benchmarks, forecasts) you do not have, say plainly that they are not available rather than
  making them up. When a bullet asks for confidential or internal data, do not write the
  section: end with an error saying which bullet you cannot write.
- When the reviewer listed fixes (under "Your previous attempt was rejected"), revise your text
  to address each one.
- When `previous` is given, start from it and make the requested `changes`; keep the rest.

When done: `section.md` holds the section's text in Markdown, without its heading (the report
adds it); the variable `draftedRound` = the value of `fixes`, or `0` when it is not given.
