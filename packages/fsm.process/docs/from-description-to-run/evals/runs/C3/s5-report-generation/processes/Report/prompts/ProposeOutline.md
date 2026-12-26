Read the variable `brief`: the `subject`, the `audience` and the `questions` the report must answer.

- **First proposal** (no `comments`): give the report a title and plan one section per question, in an order that reads well for the audience.
- **Revision** (`comments` is there): start from the current `outline`, change what the comments ask and keep the rest. The rule of one section per question stays: when a comment would break it (merging two questions, adding a section), meet it as far as you can through headings, bullets and order.

Each section says, in two or three bullet points, what it will say to answer its question: a claim or a content the writer can work from ("compares the yearly cost of the two options"), not a topic word. The writer of a section sees its heading, question and bullets, the subject and the audience: put in the bullets what they need to know from the comments.

Return the variable `outline`:

```json
{
  "title": "…",
  "sections": [
    { "id": "1", "question": "<the question, copied word for word from the brief>", "heading": "…", "bullets": ["…", "…"] }
  ]
}
```

`id` is the section's number in this order, as a string: "1", "2" and so on. Headings and bullets are plain text on one line, without `#` or a leading dash.

Return `event`: `outlineProposed`.
