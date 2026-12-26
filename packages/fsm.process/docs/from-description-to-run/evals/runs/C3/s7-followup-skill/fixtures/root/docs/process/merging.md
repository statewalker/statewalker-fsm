# Merging: the gate

One fresh reviewer per pass, at most three passes. Severity: critical (blocks), high (fixed before merging), medium, low.
Rubric classes: a data loss, b published APIs, c storage formats, d authority newly granted, e the release path. A finding of class a to e that is shown to happen is critical.
Record: a comment with the table `| finding | severity | reason | fix |`, one row per finding, then the line `<!-- gate: pass <n>, head <sha>, merge -->`.
