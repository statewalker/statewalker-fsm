For each repository of `laneList`, clone its origin `<origins>/<name>.git` (the `origins` variable; `name`
is the part after the `/`) into `scratch/<name>` of your folder. Then:

1. list its deferred bugs: open issues labelled `deferred` (`gh issue list --repo <repo> --json number,title,labels`), as `owner/repo#n title`;
2. note its release mechanics from its own `PUBLISHING.md` or `.github/workflows/ci.yml`: how the version
   pull request is made (`versionPr`), which job publishes (`publishJob`), and how a first publish works
   (`firstPublish`, saying "first publish needed: <packages>" when a package of the repository is not on npm
   yet: check each with `npm view <name> version`).

When an origin cannot be cloned, write `"unknown: origin not found"` in its three release fields.

Return the variable `repoNotes`: `[{ "repo": "acme/core", "deferredBugs": [], "release": { "versionPr": "…", "publishJob": "…", "firstPublish": "…" } }]`, one per lane repository.
