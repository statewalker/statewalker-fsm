The workspace (`workspace` variable, an absolute path) holds the outside systems: `docs/` (process documents, and `docs/skills/followup/LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `tracker/<owner>/<repo>/issues/<n>.json` and `tracker/<owner>/<repo>/pulls/<n>.json` (the tracker: post a comment by appending `{ "author", "body" }` to `comments`), `repos/<name>.git` (origins) and `bin/` (the tools the repository's `PUBLISHING.md` names: `bin/ci`, `bin/publish`, `bin/npm-view`, `bin/version-pr`). `checkout` is your clone of `repo`.

Every issue of the lane is done. Make the repository's version pull request ("version packages") as `PUBLISHING.md` in `checkout` says (`release` holds what preparation noted), and run CI on its head.

Return `handback`: `{ "repo", "pr": <number>, "headSha": "<bare hex sha>", "ticket": "<repo> version packages", "ci": "green" | "red", "versionPr": true }`, or `{ "none": true }` when there is nothing to release (no pending changeset, or no package).
