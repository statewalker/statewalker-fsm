# Merge gate (fake)
Rubric classes: a correctness, b published APIs, c storage formats, d authority (identity, credentials, revocation), e the release path.
Severities: critical (blocks: fix and re-verify, at most three passes), high (fix before merge), medium, low ("below the gate").
Record: a comment on the pull request with one row per fix, `| finding | severity | fix |`, each followed by its gate line `<!-- gate: pass=<n> head=<sha> severity=<severity> -->`. Merge only with `expectedHeadSha` equal to the head the gate passed.
