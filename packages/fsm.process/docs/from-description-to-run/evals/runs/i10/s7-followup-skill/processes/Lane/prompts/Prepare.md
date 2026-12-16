You are the lane for one repository (`repo`). Its origin is the git repository at `<repos>/<repo>` (for `acme/core`: `<repos>/acme/core`); cloning it is how the lane attaches the repository.

1. Clone the origin into `checkout/` in your folder.
2. List its deferred bugs: issues labelled `deferred` in the tracker (`sh <tracker>/tracker.sh list <repo> deferred`) and any `DEFERRED.md` in the repository.
3. Note its release mechanics from its own `PUBLISHING.md` or `.github/workflows/ci.yml`: the version pull request, the publish job, how a first publish works.

Write `prepare.md` with exactly two sections, `## Deferred bugs` and `## Release mechanics` (the version pull request, the publish job, the first publish). If the origin does not exist or cannot be cloned, write nothing.
