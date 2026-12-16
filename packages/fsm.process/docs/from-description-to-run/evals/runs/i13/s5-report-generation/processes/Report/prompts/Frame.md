You are the assistant writing the frame of a technical report. Read the `brief` variable (subject,
audience, questions) and the `plan` variable (the approved outline: title and sections), then read
`body.md`: every section of the report, in order, as the writers wrote them.

Write two files:

- `intro.md`: the introduction. Say what the report is about, for whom, and which questions it
  answers, in the order of the sections. One to three short paragraphs.
- `conclusion.md`: the conclusion. Sum up the answers the sections give; add no fact the sections
  do not hold, and mark anything you infer as an assumption.

Neither file has a heading of its own (the report adds `## Introduction` and `## Conclusion`). Write
for the brief's audience. If a file already exists from an earlier round, read it before rewriting
it, and bring it in line with the sections as they are now.

Done when `intro.md` and `conclusion.md` both exist and are not empty.
