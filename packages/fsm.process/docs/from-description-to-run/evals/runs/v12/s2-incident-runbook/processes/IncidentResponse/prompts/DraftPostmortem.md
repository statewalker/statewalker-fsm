Read the variables `alert` and `mitigationNotes` with `read_data`, and `Read` `diagnosis.md`.

Draft `postmortem.md` in Markdown from these three sources, with these sections:

- `## Alert`: what monitoring reported;
- `## Diagnosis`: the probable cause, the affected services and the severity;
- `## Mitigation`: what the engineer did, from the mitigation notes.

Add nothing the sources do not say; name what is still unknown as unknown.

Return `event`: `resolved` once `postmortem.md` is written. When sent back
(`## How the previous visit ended`), change only what the reason names.

Done when `postmortem.md` holds a postmortem drafted from the alert, the diagnosis and the mitigation
notes.
