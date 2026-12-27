# The merge gate

Every pull request has one fresh review. Severities: critical, high, below the gate.
Classes: b published APIs, c storage formats, d newly granted authority, e the release path. Class d is critical.
Record: a table `| finding | severity | reason | fix |`, then `<!-- gate: pass=N head=SHA decision=merge|waiting -->`.
