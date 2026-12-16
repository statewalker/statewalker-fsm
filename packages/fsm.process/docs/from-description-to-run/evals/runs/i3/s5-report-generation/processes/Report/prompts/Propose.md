Read the `brief` variable: its `subject`, its `audience` and its `questions` (one to eight).

Write one section per question, in the order of the questions. Each section has a `heading` (a short
phrase, not the question itself) and two or three `bullets`: what the section will say. Carry the
question's own key words into the bullets (for example "figures", "numbers", "unpublished",
"confidential") so the writer knows what the section needs. Give the report a `title`.

When the outline was sent back, revise it following the requester's comments (they are under
"Your previous attempt was rejected") and keep what they did not ask to change.

Return the variable `outline` as `{ "title": "...", "sections": [{ "heading": "...", "bullets": ["...", "..."] }] }`
and the variable `outlineStamp` equal to `outlineRevision` (0 when it is absent). Write the same
outline to `outline.md` in Markdown: the title as `#`, each section as `##` with its bullets.

If the brief refers to a document, attachment or link you cannot read here (you work in an empty
folder with no network), stop and fail: do not invent its content.

When done: `outline.md` exists, and `outline` and `outlineStamp` are returned.
