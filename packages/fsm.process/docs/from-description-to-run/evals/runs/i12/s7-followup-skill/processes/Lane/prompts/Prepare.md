The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

Clone the repository named by `repo` (the local equivalent of attaching it to the session).
List its deferred bugs with the tracker (issues labelled `deferred`). Read its own
`PUBLISHING.md` or `.github/workflows/ci.yml` and note its release mechanics: the version pull
request, the publish job, and how a first publish works.

Write `prep.md` with exactly two sections: `## Deferred bugs` (one line per bug, or `none`) and
`## Release` (the version pull request, the publish job, the first publish).

If the origin does not exist or cannot be cloned, write nothing.
