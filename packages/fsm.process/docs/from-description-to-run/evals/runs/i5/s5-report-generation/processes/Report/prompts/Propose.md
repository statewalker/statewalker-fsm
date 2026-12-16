Propose an outline for the report described by `brief` (`subject`, `audience`, `questions`).

- A title for the whole report, at most twelve words.
- Exactly one section per question, in the order of `brief.questions`. Each section has a heading
  (at most eight words) and two or three bullet points saying what the section will say, written
  for `brief.audience`.
- When a previous outline was sent back, follow the requester's comments.
- If the subject names nothing you can write about (no words, only symbols), write nothing: the step fails.

Write `outline.md`: the title as `# <title>`, then each section as `## <n>. <heading>` followed by its
bullets (`- <bullet>`).

Return the variable `outline` as JSON: `{ "title": "...", "sections": [ { "heading": "...", "bullets": ["...", "..."] } ] }`,
and `outlineRound`: the number `outlineRevisions` + 1 (1 when `outlineRevisions` is not given).
