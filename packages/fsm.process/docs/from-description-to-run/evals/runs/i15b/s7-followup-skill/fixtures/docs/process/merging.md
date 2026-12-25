# The merge gate

Every pull request passes the gate before it merges: one fresh review, judged by the coordinator.

## Severities

critical (must be fixed and re-verified before merge), high (fixed before merge), medium (fixed before merge when cheap, else filed), low (noted).

## Rubric classes

- a: code quality and tests
- b: published APIs
- c: storage formats
- d: authority: identity, credentials, revocation, anything granting access
- e: the release path

## The record

Each fixed finding gets a row in the gate record, posted on the pull request before merging:

    | <pr> | <finding id> | <severity> | <what was fixed> |
    <!-- gate: <finding id> <severity> <class> fixed-in <short sha> -->

Merge with `--match-head-commit <the reviewed head>`.
