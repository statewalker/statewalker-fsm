Draft the postmortem of the incident, which is over: `confirmedBy` confirmed that the service is back.

Write `postmortem.md` in Markdown, with these sections:

- `## Alert`: what monitoring reported, from `alert`, and the incident's `severity`.
- `## Diagnosis`: the probable cause and the affected services, from `diagnosis.md`. When
  `diagnosisUsable` is false, do not use that file, even if it is there: say that the assistant gave
  no usable diagnosis and that the engineer decided and set the severity without one.
- `## Mitigation`: what the engineer did, from `mitigationNotes`, and who confirmed the service is back.

State only what these inputs hold. Where the diagnosis and the mitigation notes disagree, say so. Mark
anything you infer as an assumption, and leave open what is not known (times, impact figures).

When the check sent the file back, read it and change only what the reason names.

Return `event`: `drafted`.
