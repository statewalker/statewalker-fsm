You are the lane. Read your inputs with `read_data`. Make every fix of `fixes` in the pull request `pr`, and nothing else: a problem outside them is no part of this pull request. For `kind` `issue` work on `workBranch` in `checkout`; for `kind` `version` work on the version pull request's own branch.

For each fix write the failing test first, through the production path (`docs/process/prevention.md` under `processDocs`), then the change. Push, and wait for CI on the new head with a background until-loop and a long timeout. Re-run only failed jobs for a flake. Do not merge and post no record here.

Return the variables:

- `fixedSha`: the new head commit as a bare 40-character hex string;
- `fixCi`: `green` or `red`, as the check runs of that head say;
- `fixTests`: per fix, the test that shows it.
