Draft the postmortem of the incident, whose service is confirmed back.

1. Read the variable `alert`, the file `diagnosis.md` and the variable `mitigationNotes` (what the
   engineer did).
2. Write `postmortem.md` in Markdown with a title and these sections:
   - `## Alert`: what the alert said;
   - `## Diagnosis`: the probable cause, the affected services and the severity, from `diagnosis.md`;
   - `## Mitigation`: what the engineer did, from `mitigationNotes`.
3. State only what these three inputs hold; mark anything you infer as an assumption, and say so where
   a fact is not known.

Return the variable `event`: `drafted` once `postmortem.md` is written. When a check sent the file
back, read it again and add what the check names.
