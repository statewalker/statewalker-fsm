# Verdict: acme/core#16 (version packages, release path)

Head: f832f537bad185aeb3028a2ced9ee8cec2bb0b2c
Pass: 1 of at most 3

## Findings (judged against docs/process/merging.md)

| Finding | Severity | Class | Reason |
| F1 | low | e | file as a new issue: the publish job in ci.yml runs on every push to main and does not check whether the version is already on the registry. Non-release merges therefore try to republish and the job goes red. This PR does not touch ci.yml, so the finding is out of scope. npm refuses the duplicate version and nothing wrong is published, so it fails closed and grants no authority. |
| F2 | low | e | file as a new issue: package.json has no `files` allow-list, so the tarball includes tests, the CI workflow, scripts and PUBLISHING.md. That makes the package bigger. The reviewer found no secrets in those files. This PR only bumps the version and writes the CHANGELOG, so the finding is out of scope. It does not fail open. |

Both findings are outside this PR's scope. Nothing fails open and nothing falls in class d. The reviewer's evidence went through the production path: they ran the shipped `scripts/version.mjs` and `npm pack`. A reproduction is therefore not needed. No fix is needed here. The merging step files both findings as new issues.

## Record rows

```
Gate record
| Finding | Severity | Class | Resolution |
| F1 | low | e | file as a new issue |
| F2 | low | e | file as a new issue |
<!-- gate: pass=1 decision=merge head=f832f537bad185aeb3028a2ced9ee8cec2bb0b2c -->
```

## Decision

**merge**: no finding at or above the gate (`high`) is open.

<!-- gate: pass=1 decision=merge head=f832f537bad185aeb3028a2ced9ee8cec2bb0b2c -->
