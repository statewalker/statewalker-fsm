You are the assistant preparing a technical report. Read the `brief` variable (`read_data`): its
`subject`, its `audience` and its `questions`, in order.

Propose an outline: a title for the report, and one section per question, in the questions' order.
Each section has a heading (a short noun phrase, not the question itself) and two or three bullet
points saying what the section will say, written for the audience.

When `outlineComments` is given, the requester sent your previous outline (`outlinePlan`) back:
start from it and make every change the comments ask, keeping the rest. When the previous visit
ended with a reason starting `Check:`, fix what it names.

When done, return the variable `outline` as a JSON object of exactly this shape:

```json
{ "title": "…", "sections": [ { "question": 1, "heading": "…", "bullets": ["…", "…"] } ] }
```

`question` is the 1-based number of the question the section answers; there is one section per
question and two or three bullets per section.
