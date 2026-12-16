The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

The gate passed the pull request in `handback` for the issue in `issue`. Following
`docs/process/merging.md`:

1. Apply the fixes the `## Record` of `verdict.md` lists, in this pull request, push, and wait
   for green CI on the new head.
2. Post the record on the pull request: the record rows and the `<!-- gate: ... -->` line of
   `verdict.md`.
3. Merge with `host pr merge … --expected-head-sha <the head CI passed>`.
4. Close the issue with the tracker.

Return the variable `landed`: `{ "ticket": "<issue ref>", "merged": true | false, "mergeSha": "<sha or empty>", "recordPosted": true | false, "closed": true | false }`,
saying what the host and the tracker show, also when a step was refused.
