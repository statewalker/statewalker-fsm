The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

Fix the critical findings of `verdict.md` on the pull request in `handback` (branch `branch`):
a test showing each one first, then the fix. Push and wait until CI on the new head is green
(`host ci`; re-run only failed jobs on a flake).

Return the variable `handback`: `{ "pr", "headSha": "<new 40-hex head>", "ci": "green" | "red", "ticket" }`
with the same `pr` and `ticket`. If you could not push a fix, return the old head unchanged.
