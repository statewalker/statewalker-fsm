Propose an outline for a technical report on `brief.subject`, written for `brief.audience`, that answers
every question in `brief.questions`.

Return the variable `outline` as a JSON object of exactly this shape:

```
{ "title": "<the report's title>",
  "sections": [ { "heading": "<a short heading>", "bullets": ["<what the section will say>", "<…>"] } ] }
```

- one section per question, in the order of the questions;
- each section has a heading and two or three bullets (never fewer, never more);
- the bullets say what the section will say, for this audience.

When the previous visit ended with comments from the requester or with a problem in the previous outline,
revise the outline to answer them.

If a question cannot be answered by a technical report at all (it asks for a prediction no one can make,
such as lottery numbers), return no outline: leave `outline` unset.
