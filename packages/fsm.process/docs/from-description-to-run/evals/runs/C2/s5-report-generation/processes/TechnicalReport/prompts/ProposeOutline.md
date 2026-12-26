Read the variables `subject`, `audience`, `questions`, `questionCount` and `comments` with `read_data`.

Propose the outline of a technical report on the subject, for that audience: a title, and exactly one section per question. Return:

- `title`: the report's title, one line.
- `sections`: a list in reading order, `questionCount` items long, each
  `{ "id": "s1", "question": "…", "heading": "…", "bullets": ["…", "…"] }`:
  - `id`: `s1` for the first question of the brief, `s2` for the second, and so on; it stays with its question when the order changes;
  - `question`: the question, copied word for word from `questions`;
  - `heading`: the section's heading, one line, no `#`;
  - `bullets`: two or three points, one sentence each, of what the section will say to answer its question.
- `event`: `outlineProposed`.

When `comments` is not empty, the requester sent the previous outline (`title`, `sections`) back: revise it as the comments ask and keep what they do not touch. They may change the title, headings, bullet points and order; there is still exactly one section per question.
