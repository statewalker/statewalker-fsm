The workspace (`workspace` variable, an absolute path) holds the outside systems: `docs/` (process documents, and `docs/skills/followup/LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `tracker/<owner>/<repo>/issues/<n>.json` and `tracker/<owner>/<repo>/pulls/<n>.json` (the tracker: post a comment by appending `{ "author", "body" }` to `comments`), `repos/<name>.git` (origins) and `bin/` (the tools the repository's `PUBLISHING.md` names: `bin/ci`, `bin/publish`, `bin/npm-view`, `bin/version-pr`). `checkout` is your clone of `repo`.

You are the lane for `repo`. `verdict.md` decided `reverify`: fix every critical finding it lists on pull request `handback.pr` (same branch), tests first, push, run CI on the new head (`bin/ci <checkout>`), and update the pull request's `headSha`.

Return `handback` with the new `headSha` and `ci` (the other fields unchanged).
