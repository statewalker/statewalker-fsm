Read the brief (`brief`: subject and audience) and the questions (`questionList`) with `read_data`.

Propose an outline for a technical report on the subject, written for the audience:

- a title for the report;
- one section per question, in the questions' order (section 1 answers question 1, and so on);
- each section: a short heading (no number) and two or three bullet points saying what the
  section will say. Never fewer than two, never more than three.

When `outlineComments` holds the requester's comments on the previous outline (also in
`outline.md`), revise that outline to meet them, keeping what they do not ask to change.

Write the outline to `outline.md` for the requester to read: the title as a `# ` heading, then per
section a `## <number>. <heading>` line followed by its bullets as a `- ` list. Read `outline.md`
first if it exists.

Return the variable `outline`: an object

```
{ "title": "<title>", "sections": [ { "heading": "<heading>", "bullets": ["<point>", "<point>"] } ] }
```

with exactly one entry in `sections` per question, in order. When done, `outline.md` and `outline`
both hold the same outline.
