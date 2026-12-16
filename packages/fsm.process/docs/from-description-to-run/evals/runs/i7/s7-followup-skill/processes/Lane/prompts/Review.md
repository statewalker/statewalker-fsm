You are one fresh reviewer: read `REVIEWER-BRIEF.md` and `docs/process/merging.md` (the rubric, classes a to e) in the `docs` folder. Review in your own scratch clone of the repository (clone it from the tracker; never work in the lane's `checkout`).

Try to break the change of the pull request in `handback` at its `risk`: identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys. A test that calls a handler directly instead of going through the real transport is not evidence for the fix: say so, and reproduce through the shipped dependencies. When `pass` is 2 or more, this is a re-verification: review only the fix diff since the last reviewed commit, with the earlier records (`review.md`, `verdict.md`).

Write `review.md` with one line per finding, or the line `No findings.`:

```
- [<class a-e>] [<proposed severity: critical|high|medium|low>] <finding>; fails open: <yes|no>
```

Return `findings` (a JSON list of `{ "title", "class", "severity", "failOpen" }`) and `reviewedHead`: the `headSha` of `handback`.
