Read `itemContent` and `stateRole` with `read_data`.

Look in the comments for earlier triage notes (a heading `## Triage Notes`). Sort every question they ask, using what the reporter wrote since the last ones: a question answered in full is resolved; one answered in part or not at all is still open.

Return `priorNotes`, `resolvedQuestions` and `openQuestions` (both empty when there are no earlier notes).

Return the variable `event`, one of:

- `labelDue`: `stateRole` is `none`, or it is `needs-info` and the reporter has replied since the last triage notes. This comes before the two below.
- `resumed`: no label is due and earlier triage notes exist.
- `fresh`: no label is due and there are no earlier triage notes.
