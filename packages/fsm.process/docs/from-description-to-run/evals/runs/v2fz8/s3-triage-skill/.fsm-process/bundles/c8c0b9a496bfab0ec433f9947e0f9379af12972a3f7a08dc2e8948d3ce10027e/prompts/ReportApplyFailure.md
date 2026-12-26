Read `failure`, `labelChange`, `needsTriageChange`, `documentChanges`, `rejectionEntry`, `postedComment` and `labelsSet` (what was already done; absent when it was not) with `read_data`; when `failure` is absent, take what failed from how this state was entered.

Write `failureMessage`, addressed to the maintainer. Name the tool, step or file that failed, then each thing already done (or that nothing was changed). Do not retry anything, do not undo anything and change nothing.

Return the variable `event`, one of:

- `toolFailed`: always, once the message is written.
