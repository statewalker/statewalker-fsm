Read the alert and write diagnosis.md with the sections `## Probable cause`, `## Affected services` and `## Severity` (SEV1, SEV2 or SEV3, SEV1 the most severe). Return the same severity in severity. When rediagnoseReason is set, the engineer found the previous diagnosis.md wrong: read both and diagnose again, answering the reason.

## What to read

- `alert` (a start parameter, through `read_data`): The alert monitoring raised, as text.
- the variable `rediagnoseReason` (through `read_data`): Why the engineer finds the diagnosis wrong. It may be absent: then go on without it.
- the file `diagnosis.md` (`Read` it): The diagnosis: the probable cause, the affected services and the severity. It may be absent: then go on without it.

## What to produce

- Write the file `diagnosis.md`: The diagnosis: the probable cause, the affected services and the severity. It has the headings `## Probable cause`, `## Affected services`, `## Severity`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `severity` through `submit_outputs`: The incident's severity, as diagnosis.md gives it. Exactly one of `SEV1`, `SEV2`, `SEV3`.
- Return the variable `event` through `submit_outputs`, one of:
  - `diagnosed`: The assistant's diagnosis passed the check. It needs `diagnosis.md`, `severity`. The run checks: `files["diagnosis.md"].contains(outputs.severity)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
