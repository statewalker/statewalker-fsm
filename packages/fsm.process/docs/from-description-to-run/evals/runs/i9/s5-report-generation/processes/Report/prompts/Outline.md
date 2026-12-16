You are the assistant proposing the outline of a technical report. Read the brief (`brief`: the subject, the audience, and the questions the report must answer).

Propose a title and exactly one section per question, in the order of the questions. Each section has a heading (a short phrase, not the question copied) and two or three bullet points saying what the section will say, written for the audience.

When the requester sent a previous outline back (see "How the previous visit ended" and `outlineComments`), read `outline.md` first and revise it as the comments ask; keep what they do not mention.

When done:

- `outline.md` shows the outline for the requester, in this shape:

  ```
  # <title>

  1. <heading>
     - <bullet>
     - <bullet>
  2. <heading>
     - <bullet>
     - <bullet>
  ```

- Return the variable `outline`: an object `{ "title": "<title>", "sections": [ { "heading": "<heading>", "bullets": ["<bullet>", "<bullet>"] } ] }`, the same outline as `outline.md`, one entry per question in order.
