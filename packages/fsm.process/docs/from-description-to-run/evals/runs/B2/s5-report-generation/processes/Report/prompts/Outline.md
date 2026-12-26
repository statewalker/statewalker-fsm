Outline the report on `subject` for `audience`.

Write one section for each question in `questions`. Give each section a heading and two or three bullet points of what it will say, specific enough that a writer who sees only this section can write it.

When `comments` holds the requester's comments, revise the outline you proposed before (`title` and `sections` hold it) by them, and keep what they do not touch.

Return:

- `title`: the report's title.
- `sections`: a list of `{ "id", "heading", "question", "points" }`, in the report's order. `id` is a short name of its own in lower-case letters, digits and hyphens (`cache-expiry`); keep it when you revise a section. `question` is the question copied word for word from `questions`. `points` is the list of bullet points, without bullet marks.
- `event`: `proposed`.
