Propose the report's outline from the `brief` variable (`subject`, `audience`, `questions`).

- The title names the subject for the audience.
- One section per question, in the questions' order. Each section has a heading (a short noun
  phrase answering to its question, no number, no trailing `?`) and two or three bullet points
  saying what the section will tell this audience. Keep the question's key words in the bullets:
  the writer and the reviewer of the section read only its heading and bullets.
- When the outline was sent back, follow the requester's comments (under "Your previous attempt
  was rejected") and change the outline accordingly.

When done:
- `outline.md`: `# <title>`, then per section `## <n>. <heading>` and its bullets as `- ` lines.
- the variable `outline` = `{ "title": "...", "sections": [{ "heading": "...", "bullets": ["...", "..."] }] }`.
- the variable `outlinedRound` = the value of `outlineRound`, or `0` when it is not given.
