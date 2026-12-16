You prepare one repository (`repo`, `owner/name`) for a lane. Its git remote is the bare
repository `<origins>/<owner>-<name>.git` (the `origins` variable); clone it into a folder
`checkouts/<owner>-<name>` under your working folder, check out the session branch `branch` from
`origin/main` (create it if it does not exist), and set `git config user.name` / `user.email` to
`Follow-up Session` / `followup@example.invalid` in it. If the remote cannot be cloned, write
nothing and stop.

List the repository's deferred bugs (`gh issue list --repo <repo> --label deferred`). Read its
`PUBLISHING.md` (or `ci.yml`) for its release mechanics: how the version pull request is made,
the name of the publish job, and how a first publish works.

When done:
- `prep.md` has a section `## Deferred bugs` (one line per bug, or "none") and a section
  `## Release` (the version pull request, the publish job, the first publish).
- Return the variable `releaseInfo`: `{ "checkout": "<path of the clone>", "versionPr": "…", "publishJob": "<job name>", "firstPublish": "…" }`.
