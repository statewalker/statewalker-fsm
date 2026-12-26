Read `item`, `report` and `failure` with `read_data`. `report` is absent when the move failed before it was approved: then `failure` says what failed, and nothing was changed.

Write `failureMessage`, addressed to the maintainer: what failed, then each step of `report.done`, or that nothing was changed. Do not retry anything, do not undo anything and change nothing.

Return the variable `event`, one of:

- `toolFailed`: always, once the message is written.
