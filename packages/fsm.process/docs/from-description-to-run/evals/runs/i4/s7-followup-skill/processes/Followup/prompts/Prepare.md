For each lane in `lanes`, prepare its repository. In this environment "attach with add_repo, clone and register" means: the checkout is the folder `<repos>/<name>` (the part after `/` in the repository), which must exist and be a git repository. If it does not exist, fail: write nothing.

From the tracker JSON (path in `tracker`, `repos.<owner/name>`) list the repository's deferred bugs, and read its release mechanics from its own `PUBLISHING.md` (or `ci.yml`) in the checkout, completed by the tracker's `repos.<repo>.mechanics` (the version pull request, the publish job, how a first publish works, and its packages with `published` and `trusted`).

Return `prepared`: `[{ repo, checkout, deferredBugs, mechanics: { versionPr, publishJob, firstPublish, packages: [{ name, published, trusted }] } }]`, one entry per lane.
