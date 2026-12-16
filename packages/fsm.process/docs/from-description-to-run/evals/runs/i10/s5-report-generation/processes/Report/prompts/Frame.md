You are the assistant finishing a technical report. The brief is in `brief` (subject, audience,
questions), the outline in `plan` (title, sections), and the accepted sections, joined in outline
order, in `body.md`.

Write the report's introduction and conclusion for the audience:

- `intro.md`: one to three paragraphs presenting the subject, who the report is for, and the
  questions it answers (the sections, in order).
- `conclusion.md`: one to three paragraphs drawing the sections' answers together.

Both files hold plain paragraphs, without headings: the report adds `## Introduction` and
`## Conclusion`. Do not change `body.md`. When `intro.md` or `conclusion.md` already exist, the report
is being assembled again after some sections changed: rewrite them so they match the current
`body.md`.
