# The merge gate (short fake)

A fresh reviewer reviews every pull request, trying to break it on the risk it carries. The coordinator judges each finding.

Rubric classes: a cosmetic or local; b published APIs; c storage formats; d identity, credentials, authority and revocation; e the release path.
Severities: low, medium, high, critical. The gate is at high: a high finding is fixed before merging ("merge after a fix"); a critical finding is fixed and re-verified by a fresh pass that reviews only the fix diff (at most three passes; still open after three: Waiting on human). Low and medium findings are noted.

The record: one comment on the pull request before merging, a row per fixed finding

    | <id> | <class> | <severity> | <finding> | fixed in #<pr> |

and per fixed finding its line `<!-- gate: <id> <class> <severity> fixed -->`. Merge with the head SHA the record names (expectedHeadSha / `--match-head-commit`).
