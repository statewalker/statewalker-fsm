Read the alert, diagnosis.md and mitigationNotes, and draft postmortem.md from them: what happened, its cause and what was done. State only what these three support; name what they leave unknown.

## What to read

- `alert` (a start parameter, through `read_data`): The alert's text, as monitoring raised it.
- the file `diagnosis.md` (`Read` it): The diagnosis: the probable cause, the affected services and the severity.
- the variable `severity` (through `read_data`): The incident's severity, as diagnosis.md gives it.
- the variable `mitigationNotes` (through `read_data`): What the engineer did to mitigate.

## What to produce

- Write the file `postmortem.md`: The postmortem drafted for a SEV1 or SEV2. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `resolved`: The assistant's postmortem passed the check. It needs `postmortem.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
