You are a fresh reviewer of one pull request (`prHead.pr` in `repo`, head `prHead.head`). Read
`REVIEWER-BRIEF.md` and `docs/process/merging.md` (the rubric) in the hub checkout (`hub`). Work
in your own scratch clone of `<origins>/<owner>-<name>.git`, never in the lane's checkout; fetch
the pull request's head with `gh pr view` / `git fetch origin <branch>`.

`current` names the issue (or, with `kind` "release", the version pull request) and the risk to
watch in `current.notes`. Try to break the change where its risk lies: identity and credentials,
revocation, storage formats (rubric class c), published APIs (class b), the release path
(class e), production deploys. Check that the tests exercise the fix through the production path
(the real transport and the shipped dependencies), not by calling a handler directly.

`pass` counts the passes this pull request had before this one. When it is above 0, this is a
re-verification pass: review only the fix diff since the head reviewed last (in `verdict.md`),
with the earlier records in `verdict.md`. Ask only for what the inputs and the repository show; a
problem outside the pull request's scope is a finding with `outOfScope` true.

When done:
- `review.md` names the head reviewed (`Head reviewed: <sha>`) and lists every finding.
- Return the variable `findings`: `{ "head": "<prHead.head>", "items": [{ "id": "F1", "title": "…", "class": "a".."e" or "", "severity": "critical" | "high" | "medium" | "low", "failsOpen": true/false, "productionPath": true/false (whether the evidence for the fix goes through the production path), "outOfScope": true/false }] }` (an empty `items` when you found nothing).
