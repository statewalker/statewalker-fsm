# Merging: the gate

Every pull request passes the gate: CI green on the head, one fresh reviewer, a judged verdict, a posted record.

Severity: `critical` (must be fixed and reviewed again), `high` (must be fixed before the merge), `belowGate` (a note).

Rubric classes: a, wrong result for a user; b, a published API changes; c, a storage format changes; d, a request gains authority it did not have; e, the release path.

The record is a pull request comment: one row per finding, `| <id> | <severity> | <fixed or reason> |`, and as its last line `<!-- gate: <merge|reverify|waiting> pass=<n> -->`.
