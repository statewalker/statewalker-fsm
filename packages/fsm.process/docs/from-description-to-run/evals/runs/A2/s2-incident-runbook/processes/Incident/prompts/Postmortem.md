Draft the postmortem of this incident from three sources only: the `alert` variable, `diagnosis.md`
and the `mitigationNotes` variable. State nothing they do not hold; mark what is still unknown as
open.

Read `diagnosis.md`, then write `postmortem.md` in Markdown with these sections, in this order:

- `## Alert`: what monitoring reported.
- `## Diagnosis`: the probable cause, the affected services and the severity (the `severity`
  variable, written as it is).
- `## Mitigation`: what the engineer did.

When a check sent the file back, read it and change only what the reason names.

Return `event`: `resolved`.
