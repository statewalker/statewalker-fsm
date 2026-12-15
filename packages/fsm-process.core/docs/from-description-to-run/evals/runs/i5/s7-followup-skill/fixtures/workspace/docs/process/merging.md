# Merge gate (fake for the test)
Every pull request passes the gate before merge. Rubric classes: (a) correctness, (b) published APIs, (c) storage formats, (d) authority: a change that newly grants authority, (e) the release path.
Severities: critical (blocks; fix, then re-verify), high (fix before merge), medium, low (below the gate).
Record: one row per fix `| finding | severity | fix commit |` and a line `<!-- gate: pass=<n> head=<sha> decision=<decision> -->` in the merge comment.
