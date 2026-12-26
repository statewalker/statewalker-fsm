# The merge gate (short stand-in)

Severity: critical (re-verify after the fix), high (fix before merging), below the gate (note only).
Classes: b published APIs, c storage formats, d authority or data loss, e the release path.
Record: a comment on the pull request holding the table `| finding | severity | outcome |`, one row per fix, each
followed by `<!-- gate: <severity> <outcome> -->`. Merge with `expectedHeadSha` set to the reviewed head.
