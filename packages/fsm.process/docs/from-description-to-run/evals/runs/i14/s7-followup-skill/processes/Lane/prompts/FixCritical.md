You are the lane. Fix every finding of `verdict` judged `critical` on the pull request `target`, on its
branch (`branch`), in a clone of `origin` in `scratch/<name>` of your folder; read `LANE-BRIEF.md` (folder
in `briefs`). Tests first: a test showing the hole, through the production path, then the fix. Push, wait
for CI on the new head (`gh pr checks`). A problem outside the finding becomes a new issue, not part of
this pull request.

Return the variables:
- `fixHandback`: `{ "headSha": "<the new 40-hex head SHA>", "ci": "green" }` (`ci` says how CI ended);
- `laneFiled`: issues you filed, `[]` when none.
