Propose an outline for the report described by `brief`.

- The title names the subject for the audience.
- One section per question of `brief.questions`, in the same order. Each section has a short
  `heading` (unique within the outline) and two or three `bullets`: what the section will say to
  answer its question for `brief.audience`.
- When `outlineComments` is given, the requester sent `outline` back: revise that outline so the
  comments are addressed and keep the rest.
- State only what the brief supports; mark anything else in a bullet as an assumption.

Return the variable `outline` as a JSON object:
`{ "title": "...", "sections": [ { "heading": "...", "bullets": ["...", "..."] } ] }`
with exactly as many sections as `brief.questions` has items.
