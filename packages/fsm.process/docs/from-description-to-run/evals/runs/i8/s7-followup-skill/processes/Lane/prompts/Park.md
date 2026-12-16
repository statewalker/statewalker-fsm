The workspace (`workspace` variable, an absolute path) holds the outside systems: `docs/` (process documents, and `docs/skills/followup/LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `tracker/<owner>/<repo>/issues/<n>.json` and `tracker/<owner>/<repo>/pulls/<n>.json` (the tracker: post a comment by appending `{ "author", "body" }` to `comments`), `repos/<name>.git` (origins) and `bin/` (the tools the repository's `PUBLISHING.md` names: `bin/ci`, `bin/publish`, `bin/npm-view`, `bin/version-pr`). `checkout` is your clone of `repo`.

The gate decided Waiting on human for `current` (pull request `handback.pr`): either the decision was `waitingOnHuman`, or a critical finding is still open after three passes (`verdict.md`). Leave the pull request open. Comment on the issue `current.ref` a line starting `Waiting on human:`, followed by the exact steps the human must take.

Return `waitingSteps`: the steps alone, as one line, without the `Waiting on human:` prefix or the issue reference.
