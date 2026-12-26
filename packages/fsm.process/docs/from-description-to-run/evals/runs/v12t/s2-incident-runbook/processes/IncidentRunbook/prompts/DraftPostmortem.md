Draft the postmortem of the incident.

Read the `alert` and `mitigationNotes` variables with `read_data`, and `diagnosis.md` with `Read`.

Write `postmortem.md` in Markdown with these sections:

- `## Alert`: what monitoring reported.
- `## Diagnosis`: the probable cause, the affected services and the severity.
- `## Mitigation`: what the engineer did, in the order the notes give.

Use only what these three sources say. Do not invent times, numbers, people or follow-up actions; where
they leave something open, say it is not recorded.

Return `event`: `resolved` once `postmortem.md` is written.

When the previous visit ended with a failed check (`## How the previous visit ended`), change only what
the reason names.

Done when `postmortem.md` holds a postmortem drafted from the alert, `diagnosis.md` and the mitigation notes.
