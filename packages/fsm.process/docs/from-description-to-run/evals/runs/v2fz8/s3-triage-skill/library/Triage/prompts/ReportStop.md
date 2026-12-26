Read `stopReason`, `request`, `reference` and `failure` with `read_data`.

Write `stopMessage`, addressed to the maintainer, by `stopReason`:
- `mappingMissing`: the label mapping is missing; run `/setup-matt-pocock-skills`, then invoke `/triage` again;
- `notUnderstood`: the request could not be understood; quote it;
- `itemNotFound`: the tracker has no such issue or PR; name it;
- `trackerUnreadable`: the issue tracker could not be read: what failed, and that nothing was changed.

Ask no question and do not wait for an answer: triage stops here.

Return the variable `event`, one of:

- `told`: always, once the message is written.
