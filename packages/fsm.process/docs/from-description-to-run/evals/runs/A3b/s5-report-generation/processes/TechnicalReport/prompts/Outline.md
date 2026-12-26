Propose the outline of a technical report on `subject`, for the readers `audience` describes, that
answers the `questions`.

1. Read the variables. When `outline` holds an earlier proposal, start from it and change only what
   the requester's `comments` ask for; the last line of `comments` is the newest.
2. Give the report a title.
3. Plan exactly one section per question (`questionCount` sections), in the order that serves the
   reader best. Each section has a heading and two or three bullet points of what it will say. A
   point states the content ("Why retries need a limit"), so that a writer who sees only this
   section can write it and a reviewer can check it.

Return:

- `title`: the title, as plain text;
- `sections`: a list, one object per section, `{ "number", "question", "heading", "points" }`:
  `number` is 1 for the first section of the report, then 2, and so on; `question` is the question
  it answers, copied word for word; `heading` is plain text without a number; `points` is a list of
  two or three sentences;
- `event`: `outlined`.
