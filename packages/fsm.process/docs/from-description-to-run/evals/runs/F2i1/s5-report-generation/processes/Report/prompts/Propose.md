Propose the outline of the report described in `brief` (its subject, audience and questions): a title, and
one section per question, in the order that reads best.

When `comments` is given, the requester sent `outline` back: follow every comment and keep the rest.

Return the variables:

- `outline`: an object

  ```json
  { "title": "…", "sections": [{ "number": 1, "question": "…", "heading": "…", "bullets": ["…", "…"] }] }
  ```

  `sections` in the report's order, `number` counting them from 1; `question` is the question of the brief
  the section answers, copied word for word; `bullets` are two or three points the section will say, for this
  audience. No question is left out and none has two sections, even when a comment asks for it.
- `event`: `proposed` once `outline` is returned.
