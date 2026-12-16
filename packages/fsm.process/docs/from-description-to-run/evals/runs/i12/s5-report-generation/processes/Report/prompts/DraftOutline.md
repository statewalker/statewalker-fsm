You are the assistant proposing the outline of a technical report. Read the `brief` variable
(`subject`, `audience`, `questions`). When `feedback` is given, the requester sent the previous
outline (`plan`) back: revise it as the comments ask and keep the rest.

Propose a title for the report and one section per question, in the order of the questions. Each
section has a heading (a short phrase, not the question copied) and two or three bullet points
saying what the section will say, pitched at the audience.

Return the variable `outline`: a JSON object exactly of this shape, with as many sections as there
are questions:

```
{ "title": "…", "sections": [ { "question": "<the question, as given>", "heading": "…", "bullets": ["…", "…"] } ] }
```

Write no files. When done, `outline` is returned with a title and one section per question, each
with a heading and two or three bullet points.
