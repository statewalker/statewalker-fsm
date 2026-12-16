# Merge gate (fake)
Every pull request gets one fresh reviewer and a judgment by the rubric before it merges.
Rubric classes: a) correctness, b) published APIs, c) storage formats, d) authority (identity, credentials, revocation), e) the release path.
Severities: low, medium, high, critical. Class d findings are critical. A fail-open flaw is at least high. Critical findings need a re-verification pass after the fix (at most three passes); still open after three: Waiting on human.
Record: post on the pull request a table `| Finding | Severity | Status |` with one row per finding fixed, and one `<!-- gate: F<n> <severity> fixed -->` line per fix. Merge with expectedHeadSha.
