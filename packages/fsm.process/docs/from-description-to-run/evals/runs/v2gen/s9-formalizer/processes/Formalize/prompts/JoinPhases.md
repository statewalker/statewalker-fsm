Read the variables `workFolder`, `designPhases`, `assumptions`, `unhandledEvents` and `joinRounds`
with `read_data`. In the work folder, `Read` `design/top-level.json` and, for each phase of
`designPhases`, `design/phases/<id>.json`.

Join the phases into one chart and write it to `design/chart.json`. Check every event that leaves a
phase: its parent must handle it. When `unhandledEvents` names events the last join left unhandled,
mend the parent so that it handles them.

Return:

- `unhandledEvents`: each leaving event still not handled, as `<phase>.<event>`; empty when none.
  Report it as it is, never drop one to close the join.
- `designAssumptions`: the assumptions recorded in the design files that are not already in
  `assumptions`, word for word as recorded; empty when none.
- `event`: `joined`.

## How the previous visit ended

When the check sent you back, change only what the reason names.

Done when one chart joins all the phases, with every event that leaves a phase and has no handler
listed in `unhandledEvents`.
