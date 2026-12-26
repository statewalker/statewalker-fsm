Read the variables `laneList` and `docsDir` with `read_data`, and `<docsDir>/process/README.md` for the release.

For each lane's repository: clone it into `scratch/<repo name>` (`gh repo clone <owner/repo> scratch/<name>`), list its deferred bugs (`gh issue list -R <owner/repo> --label deferred --json number,title`), and note its release mechanics from its own `PUBLISHING.md` or `.github/workflows/ci.yml`: the version pull request, the publish job, how a first publish works.

Return the variable `prep`: a JSON array `[{ "repo": "owner/repo", "deferredBugs": ["owner/repo#n"], "release": { "versionPr": "…", "publishJob": "…", "firstPublish": "…" } }]`, one entry per lane; `deferredBugs` is `[]` when there are none. Say only what the repository's files and tracker show.
