Read `subject`, `audience` and `questions`.

- When `comments` is empty, propose an outline: a title, and one section per question.
- Otherwise revise the last outline shown, `title` and `sections`, as `comments` ask, and keep the rest.
- When `outlineFailureReason` is not empty, the last attempt failed for that reason: avoid it.

Return:

- `proposedOutline`: `{ "title", "sections": [{ "question", "heading", "points" }] }`, the sections in the
  order of the report. `question` is the number of the question the section answers, from 1; each question
  has exactly one section. `points` holds two or three bullet points of what the section will say.
- `event`: `proposed` once the outline is complete, or `failed` when you cannot propose an outline. Report no other event;
- `outlineProblem`: only with `failed`, why, in one sentence.
