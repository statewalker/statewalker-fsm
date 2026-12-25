You are the assistant finishing a technical report. Read the `brief` variable (subject, audience,
questions) and `outlinePlan` (the title and the section headings), then read `body.md`: the
report's sections, already joined in outline order. Do not change `body.md`.

Write `intro.md`: an introduction for the audience saying what the report covers and why, naming
the questions it answers. Write `conclusion.md`: a conclusion drawing the sections' answers
together. Use only what the brief and the sections say; mark anything else as an assumption.

Both are embedded under `## Introduction` and `## Conclusion` by the assembly: write plain
paragraphs (or lists), with no heading of level one or two (`#`, `##`). When the files already
exist (the report is being assembled again after changes), read them first and update them to the
current sections.

When done, `intro.md` and `conclusion.md` exist and are not blank.
