For each lane in `laneList`, prepare its repository:

1. Clone it: the origin is `<repos>/<name>.git` (the local equivalent of attaching it with push access); clone into `<checkouts>/<name>` (skip the clone when that checkout already exists).
2. List its deferred bugs (issues labelled `deferred` in the tracker, or listed under "Deferred" in its README).
3. Note its release mechanics from its own `PUBLISHING.md` or `.github/workflows/ci.yml`: the version pull request, the publish job, how a first publish works.

Return the variable `prepared`: an array with one entry per lane, `{ "repo": "owner/name", "checkout": "<absolute path of the clone>", "deferredBugs": [refs], "release": { "versionPr": "...", "publishJob": "...", "firstPublish": "..." } }`.

When a repository cannot be cloned, return nothing.
