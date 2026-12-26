Read the variables `brief` (subject, audience) and `questions` with `read_data`; when given, also `outlineComments` (the requester's comments) and `outlinePlan` (the outline they sent back). State only what they hold; mark anything else as an assumption.

Propose the report's outline: a title, and one section per question, in the questions' order. Each section has a heading (plain text, no `#`) and two or three bullet points saying what the section will say to this audience. When the requester sent the outline back, revise that outline to meet their comments and keep what they did not ask to change.

Return the variable `outline` as JSON in exactly this shape, `question` being the 1-based number of the question the section answers:

```
{ "title": "<title>", "sections": [ { "question": 1, "heading": "<heading>", "bullets": ["<point>", "<point>"] } ] }
```
