Read the variables `workFolder`, `phaseId`, `perItem`, `faultReason`, `questions`, `assumptions` and
`defaultLoopLimit` with `read_data`. In the work folder, `Read` `design/top-level.json`,
`source.md`, `inventory.json` and `model.json`, and `design/phases/<id>.json` of each phase yours
depends on.

Write `design/phases/<phaseId>.json` in the work folder: the states, the events of each state with
where each leads, the rules that pick between them, the ways the phase ends (those the top level
names), `subProcess` when `perItem` is true (the separate process started once per item), and
`assumptions`, each new one you had to make (a loop nobody bounds gets `defaultLoopLimit`, recorded
here). Follow the owner's answers and the assumptions; invent nothing.

When `faultReason` is not empty, the file already exists: mend what it names and keep the rest.

Return `states`, `events` (as `<state>.<event>`), `rules` (one line each), `subProcess` (empty when
`perItem` is false) and `event`: `drawn`.

## How the previous visit ended

When the check sent you back, change only what the reason names.

Done when the phase's inside is drawn: its states, its events and the rules that pick between them.
