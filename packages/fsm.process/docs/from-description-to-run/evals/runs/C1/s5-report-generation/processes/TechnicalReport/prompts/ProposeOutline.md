Read the variables `subject`, `audience` and `questions` with `read_data`. The questions are numbered by their place in the list, from 1.

Propose the outline of a technical report on the subject, for that audience:

- a title;
- one section per question: no question left out, merged or split, none added. Put the sections in the order the report should have;
- for each section, a heading and two or three bullet points of what the section will say to answer its question.

When `outlineComments` is not empty, the requester sent the outline back. Start from the current `title` and `outline`, change what the comments ask, and keep the rest.

Return:

- `title`: one line, without Markdown marks;
- `outline`: the list of sections in report order, each `{ "question": <the question's number>, "heading": "<one line, no # marks>", "points": ["<one sentence>", "<one sentence>"] }`;
- `event`: `outlineProposed`.
