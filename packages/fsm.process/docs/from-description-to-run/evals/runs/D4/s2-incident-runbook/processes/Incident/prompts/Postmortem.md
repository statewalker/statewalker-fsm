Read the alert, diagnosis.md and mitigationNotes, then write postmortem.md with the sections `## Alert`, `## Diagnosis` and `## Mitigation`. State only what these three support.

## What to read

- `alert` (a start parameter, through `read_data`): The alert monitoring raised.
- the file `diagnosis.md` (`Read` it): The diagnosis: the probable cause, the affected services and the severity.
- the variable `severity` (through `read_data`): The severity diagnosis.md gives.
- the variable `mitigationNotes` (through `read_data`): What the engineer did to mitigate the incident.

## What to produce

- Write the file `postmortem.md`: The postmortem: the alert, the diagnosis and the mitigation. It has the headings `## Alert`, `## Diagnosis`, `## Mitigation`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `resolved`: The assistant's postmortem passed the check. It needs `postmortem.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
