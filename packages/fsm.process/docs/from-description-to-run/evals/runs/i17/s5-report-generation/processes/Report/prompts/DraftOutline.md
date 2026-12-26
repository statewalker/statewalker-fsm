Read the variable `brief` (subject, audience, questions) with `read_data`. When the outline was sent back, also read `outlinePlan` (the outline last proposed) and `outlineComments` (the requester's comments): start from that outline and apply every comment; leave the rest as it was.

Propose the outline of a technical report on the subject, for the audience:

- a title;
- one section per question, in the order of the questions, never two sections for one question nor one for two;
- each section with a heading (a short noun phrase, not the question itself) and two or three bullet points saying what the section will say in answer to its question.

State only what the brief holds; where a bullet rests on an assumption about the subject, say "assumed" in it.

Return the variable `outline` as JSON in exactly this shape, `question` being the number of the question the section answers, from 1:

```json
{ "title": "<title>", "sections": [ { "question": 1, "heading": "<heading>", "bullets": ["<point>", "<point>"] } ] }
```
