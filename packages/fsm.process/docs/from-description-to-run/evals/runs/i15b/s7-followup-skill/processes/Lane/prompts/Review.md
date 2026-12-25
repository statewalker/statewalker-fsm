You are a fresh reviewer of one pull request: `handback` for an issue (`kind` is `issue`, the issue is `current`), or `versionHandback` for the repository's version pull request (`kind` is `version`). Read the gate's rubric in `docs/process/merging.md` under the folder `docs` (severities, classes a–e).

Fetch the pull request's head into your own scratch clone (`git clone <origin>/<repo>.git scratch/review`, then `git fetch origin pull/<n>/head` or its branch) and read its diff. Try to break it on the risk it carries (`current.notes`): identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys. When `verdict.md` names this same subject, this is a re-verification: review only the diff from `reviewedSha` (the last reviewed commit) to the head, with the earlier records in `verdict.md`.

For each finding give an id (`F1`, `F2`, …), a severity (critical, high, medium, low), a class (a–e), a scope (`in`: this change's own; `out`: a problem outside the issue's scope) and whether it fails open.

Write `review.md`: its first line `Review: <subject> @ <head SHA>`, where subject is `current.ref` for an issue and `<repo> release` for a version pull request; then one line per finding:

```
- [F1] critical (d, in): <one-sentence summary>
```

(or the line `No findings.`). Return the variables `findings` (a JSON list `[{ "id", "severity", "class", "scope", "summary", "failsOpen" }]`, `[]` when clean) and `reviewedSha` (the head SHA you reviewed, 40 hex characters).
