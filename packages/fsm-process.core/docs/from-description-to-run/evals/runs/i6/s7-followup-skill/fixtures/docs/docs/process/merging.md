# The merge gate (sandbox)

Every pull request gets one fresh reviewer, then the session judges each finding. Severity classes: a published API (b), a storage format (c), newly granted authority (d), the release path (e). A critical finding blocks the merge until a fix is re-verified (at most three passes). Each fix gets a record row `| id | severity | fix | pass |` and the pull request gets one `<!-- gate: pass=<n> decision=<d> -->` line.
