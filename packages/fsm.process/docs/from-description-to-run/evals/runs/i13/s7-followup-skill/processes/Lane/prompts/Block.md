You are the lane. The pull request `prHead.pr` of `repo` stays open: `holdWhy` says why (the last
verdict, when the gate held it, is in `verdict.md`). With `kind` "issue" comment on the issue in
`current`; with `kind` "release" comment on the version pull request. The comment starts with
`Waiting on human:` and gives the exact steps the human must take (what to decide or fix, on which
pull request, then what to merge or close), as `docs/agents/issue-tracker.md` (hub checkout `hub`)
says. Do not close or merge anything; this lane stops for this repository.

When done, return the variable `hold`: `{ "target": "owner/name#n", "comment": "<the comment as posted>" }`.
