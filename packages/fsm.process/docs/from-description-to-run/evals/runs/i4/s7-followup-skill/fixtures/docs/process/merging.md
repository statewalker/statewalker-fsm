# Merging: the gate
Every PR gets one fresh reviewer. Rubric classes: a) style, b) published APIs, c) storage formats, d) authority/credentials, e) release path. Severity: low, high, critical; class d is critical. Each fix gets a record row `| finding | severity | fix commit |` and a `<!-- gate: <sha> pass <n> -->` line. Merge with expectedHeadSha.
