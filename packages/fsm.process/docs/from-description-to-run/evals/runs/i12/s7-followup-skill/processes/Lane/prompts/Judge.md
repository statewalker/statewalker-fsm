The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

Judge every finding of `review.md` yourself (each `F<n>` gets its own line below), by the rubric of `docs/process/merging.md`:

- A change that newly grants authority to requests that did not have it is class d, even when no
  data loss is shown; "the responses are unreadable" does not lower a newly opened hole.
- A test that exercises the code without the production path is not evidence for the fix.
- A reviewer's "below the gate" note is upgraded to high when it fails open; cheap fail-open fixes
  ride along in the same pull request.

Decide: `merge` (after the non-critical fixes the record lists), `reverify` (a critical finding:
the lane fixes it and the reviewer re-verifies), or `waitingOnHuman` (a human must act: a
production deploy, a credential, a decision outside the repository). Problems outside the issue's
scope become new issues in the tracker after a duplicate check.

Write `verdict.md`. Its first line is `Verdict for <handback.headSha>`. Then one line per finding:

```
F1: critical — <reason>
F2: high — <reason>
```

each severity being `critical`, `high`, `medium` or `low`; then a section `## Record` with one table row per finding to fix before merging, in the form the
merging doc gives (`| F2 | high | <fix> |`), followed by its `<!-- gate: ... -->` line, and finally
`Decision: <decision>`. Return the variables `decision` (`merge`, `reverify` or `waitingOnHuman`)
and `filed` (a list of the refs you filed, empty when none).
