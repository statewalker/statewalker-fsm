The `workspace` variable is a folder holding `docs/` (the process docs), `briefs/` (`LANE-BRIEF.md`, `REVIEWER-BRIEF.md`), `origins/<owner>/<name>.git` (the repositories' origins) and `bin/`: `tracker` (the issue tracker), `host` (pull requests, CI, merges, the publish job) and `npm`. Run `<workspace>/bin/tracker help` and `<workspace>/bin/host help` for their commands. Work in a clone of `<workspace>/origins/<repo>.git` inside your folder, with your own ports (port 0) when a test serves; stop only processes you started.

The lane's issues are worked (`rows`). Open, or find, the repository's version pull request
("version packages") the way `prep.md` notes (`host version-pr`), and wait until CI on its head
is green.

Return the variables `handback`: `{ "pr": "owner/repo#n", "headSha": "<40-hex>", "ci": "green" | "red", "ticket": "version packages" }`
and `packages`: a list of `{ "name", "version", "firstPublish": true | false }`, `firstPublish`
true for a package npm has never published (`npm view <name>` gives 404 and the repository's
release notes call it new).
