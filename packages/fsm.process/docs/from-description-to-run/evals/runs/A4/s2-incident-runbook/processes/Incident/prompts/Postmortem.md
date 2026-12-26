Draft the postmortem of the incident. It was mitigated and its service is confirmed back.

Work from three sources: the `alert` variable, the file `diagnosis.md` (read it) and the
`mitigationNotes` variable, which hold what the engineer did. `severity` is the incident's severity.

First write the file `postmortem.md` with the Write tool; return your outputs only once the file exists.
It is Markdown, with a section per source:

- `## Alert`: what monitoring reported, and when, if the alert says so;
- `## Diagnosis`: the probable cause, the affected services and the severity;
- `## Mitigation`: what the engineer did, from the notes.

State only what these sources hold. Where something a reader would expect is not in them (a time, a
number of customers), say that it is not known; mark anything you infer as an assumption.

Return `event`: `drafted` once `postmortem.md` is written. When a check sent the draft back, read the
file and change only what the reason names.
