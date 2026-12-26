Draft the postmortem of the incident, now that the service is back.

1. Read the `alert` variable, the file `diagnosis.md` and the `mitigation` variable (the engineer's notes).
2. Write `postmortem.md` in Markdown with these three sections, under exactly these headings:
   - `## Alert`: what was raised, and when if the alert says so;
   - `## Diagnosis`: the probable cause, the affected services and the severity;
   - `## Mitigation`: what the engineer did.

State only what these three inputs hold; mark anything else as an assumption or an open question.

Return `event`: `written`. When the previous visit ended because the file failed its check, read
`postmortem.md` and change only what that reason names.
