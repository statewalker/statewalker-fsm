Draft the incident's postmortem from three sources: the variable `alert`, the file `diagnosis.md`, and
the variable `mitigationNotes` (what the engineer did).

Write `postmortem.md` in Markdown with these three sections:

- `## Alert`: the alert, quoted word for word.
- `## Diagnosis`: the severity (the variable `severity`), the probable cause and the affected services,
  from `diagnosis.md`.
- `## Mitigation`: the engineer's notes, quoted word for word, then what they changed.

You may add sections (a timeline, follow-ups) when the three sources support them. State only what the
sources hold, and mark anything else as an assumption. Where the notes contradict the diagnosis, say so:
the engineer may have worked from their own judgement.

Return the variable `event`: `drafted`.
