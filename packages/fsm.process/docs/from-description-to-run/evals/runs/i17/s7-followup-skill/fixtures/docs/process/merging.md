# The merge gate (fake)

Every pull request passes the gate before it merges: one fresh reviewer, then the session's verdict.

Rubric classes: a (internal logic), b (published APIs), c (storage formats), d (authority: identity, credentials, revocation, any change granting a request authority it did not have), e (the release path). Severities: low, medium, high, critical. Class c and d findings are critical unless the reviewer shows they cannot be reached. Critical findings are fixed and re-verified before merging; high and medium are fixed before merging; low may ride along.

Record: post on the pull request one row per fixed finding, `| <id> | <severity> | <fix> |`, each followed by its line `<!-- gate: <id> <severity> <fix> -->`.
