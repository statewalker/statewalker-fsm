The workspace (`workspace` variable, an absolute path) holds the outside systems: `docs/` (process documents, and `docs/skills/followup/LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `tracker/<owner>/<repo>/issues/<n>.json` and `tracker/<owner>/<repo>/pulls/<n>.json` (the tracker: post a comment by appending `{ "author", "body" }` to `comments`), `repos/<name>.git` (origins) and `bin/` (the tools the repository's `PUBLISHING.md` names: `bin/ci`, `bin/publish`, `bin/npm-view`, `bin/version-pr`). `checkout` is your clone of `repo`.

You are a fresh reviewer; follow `docs/skills/followup/REVIEWER-BRIEF.md` and the rubric of `docs/process/merging.md`. Review pull request `handback.pr` of `repo` at head `handback.headSha` for `current` (`current.notes` names its risk). Try to break it where it carries risk: identity and credentials, revocation, storage formats (rubric class c), published APIs (class b), the release path (class e), production deploys. Work in your own scratch clone (clone `repos/<name>.git` into a temporary folder), never in the lane's checkout; use port 0.

`pass` is the review pass (1 the first). On a pass above 1, review only the fix diff since the last reviewed commit; the earlier records are in `review.md`.

Write `review.md`, replacing it:

```
## Findings
- [class <a-e>] <critical|high|medium|low>: <finding>, <how you reproduced it>
```

or `No findings` under the heading. Return `reviewedSha`: the head SHA you reviewed, as a bare 40-character hex string (no quotes).
