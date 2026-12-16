Propose the outline for the brief in the `brief` variable: a title for the whole report, then one
section per question, in the questions' order. Each section has a heading (a short noun phrase that
names what the question asks) and two or three bullet points saying what the section will say,
pitched at `brief.audience`.

When a previous outline was sent back, keep what the requester did not question and follow their
comments.

When done: `outline.md` holds the title as `# <title>` and, per section, `## <n>. <heading>` with its
bullets; the variable `outline` is `{ "title": …, "sections": [{ "heading": …, "bullets": [ … ] }] }`;
the variable `outlineVersion` is the value of `outlineRound`.
