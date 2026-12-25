Read the `brief` variable (`read_data`): the subject, the audience and the questions the report must answer.

Propose an outline for a technical report on the subject, for that audience: a title, and one section per question, in the order of the questions. Each section has a heading and two or three bullet points saying what it will say. Base the bullets on the subject and the question only; where you must assume something, say so in the bullet ("assumed: …").

When `outlineFeedback` is not empty, the requester sent the previous outline back with these comments: read `outline.md` first, then revise it to meet them, keeping one section per question.

When done, `outline.md` must exist with exactly this shape (no other headings, no text between the lines):

```
# <title>

## <heading of section 1>
- <bullet>
- <bullet>

## <heading of section 2>
- <bullet>
- <bullet>
- <bullet>
```
