Read the variable `brief` (`subject`, `audience`, `questions`) with `read_data`. When `outlineComments` is set, the requester sent the outline back: read it, `Read` `outline.json`, and change only what the comments ask.

Write `outline.json` as JSON:

```json
{
  "title": "The report's title",
  "sections": [
    { "id": "s1", "question": "the question, copied from the brief", "heading": "The section's heading", "bullets": ["what it will say", "what else it will say"] }
  ]
}
```

- `title` is not blank.
- `sections` holds exactly one section per question of the brief.
- Each section has its own `id` (`s1`, `s2`, …), its `question` copied word for word from the brief, a `heading`, and two or three `bullets` saying what the section will say, pitched for the audience.

Give the output `event` = `proposed`.

On a send-back (`## How the previous visit ended`), change only what the reason names.

Done when `outline.json` holds a title and one section per question, each with a heading and two or three bullet points.
