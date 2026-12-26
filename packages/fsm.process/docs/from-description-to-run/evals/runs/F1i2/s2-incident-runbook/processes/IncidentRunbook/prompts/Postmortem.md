Draft the postmortem of this incident from the `alert`, the `diagnosis` and the `mitigationNotes`.

Write it to `postmortem.md` in Markdown, with these sections:

- `## Alert`: what fired, on which service and when.
- `## Diagnosis`: the severity, the probable cause and the affected services.
- `## Mitigation`: every attempt in the order made, up to the one after which the service was confirmed back.

State only what the three inputs hold. Where they do not say something, such as how long the
incident lasted, leave it out or say it is not recorded. Return `event`: `resolved` once the file is written.
