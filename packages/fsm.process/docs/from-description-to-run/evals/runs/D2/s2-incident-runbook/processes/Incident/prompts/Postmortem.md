Read the alert, diagnosis.md and mitigationNotes. Draft postmortem.md from them: what happened, the cause, and what was done. State only what these three support.

## What to read

- `alert` (a start parameter, through `read_data`): The alert's text, as monitoring raised it.
- the file `diagnosis.md` (`Read` it): The diagnosis: the probable cause, the affected services and the severity.
- the variable `mitigationNotes` (through `read_data`): What the engineer did to mitigate the incident.

## What to produce

- Write the file `postmortem.md`: The postmortem draft of a SEV1 or SEV2 incident. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `resolved`: The assistant's postmortem draft passed the check. It needs `postmortem.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
