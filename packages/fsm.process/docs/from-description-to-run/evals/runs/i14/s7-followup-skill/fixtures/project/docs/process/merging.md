# The merge gate

Every pull request gets a review by a fresh reviewer, then a judgment by the coordinator.

## Rubric classes

- a: behaviour (wrong result, crash)
- b: published APIs (an exported name or signature changes)
- c: storage formats (anything written to disk or a database)
- d: authority (who may do what: identity, credentials, revocation)
- e: the release path (versions, publish job, package contents)

## Severities

critical (must be fixed and re-verified before merging), high, medium, low (fixed before merging when cheap).

## The record

Before merging, the lane posts one pull request comment headed `Gate record`, holding one table row per
judged finding:

    | finding | class | severity | fix |

and, last, one line per fix:

    <!-- gate: <finding id> <fix commit SHA or "none"> -->

A pull request with no findings gets a record with no rows and the line `<!-- gate: none -->`.
