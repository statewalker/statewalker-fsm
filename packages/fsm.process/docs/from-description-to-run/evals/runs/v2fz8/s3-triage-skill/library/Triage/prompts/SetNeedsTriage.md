Read `item`, `stateRole`, `priorNotes`, `labelMapping` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Set the label of `needs-triage`; when `stateRole` is `needs-info`, remove that label. Touch no other label and post nothing. Do not retry a refused change.

Return `needsTriageChange`.

Return the variable `event`, one of:

- `failed`: the tracker refused the label change. Return `failure` too: what failed and what was already done.
- `resumed`: the label is set and `priorNotes.exist` is true.
- `fresh`: the label is set and `priorNotes.exist` is false.
