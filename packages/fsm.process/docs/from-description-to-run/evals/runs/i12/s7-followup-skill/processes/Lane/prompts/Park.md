The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

The pull request in `handback` stays open: `holdReason` says why (and `verdict.md`, when the
gate held it). Leave it open. Comment on the issue in `issue` (when `kind` is `release`: on the
version pull request in `handback`) a comment starting `Waiting on human:` that gives the exact
steps the human must take, in order.

Return the variable `parked`: `{ "ref": "<the issue ref, or the version pull request's owner/repo#n>", "comment": "<the comment as posted>" }`.
