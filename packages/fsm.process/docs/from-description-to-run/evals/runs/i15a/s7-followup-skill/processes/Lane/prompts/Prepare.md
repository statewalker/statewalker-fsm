You are the lane for the repository `repo`. The outside world is the folder in `world`; put `<world>/bin` first on your `PATH` (`forge help`). The repository is the bare git repository `<world>/repos/<repo>.git`: clone it into `scratch/` (this is the local equivalent of attaching and registering it).

1. List its deferred bugs (its `DEFERRED.md`, or the tracker).
2. Note its release mechanics from its own `PUBLISHING.md` or `ci.yml`: the version pull request, the publish job, how a first publish works.
3. List its npm packages (`package.json` names) and, with `forge npm view <package>`, which of them npm does not know yet (an `E404`).

When done:
- `release.md` has the three sections `## Version pull request`, `## Publish job` and `## First publish`, each in the repository's own words and commands;
- return `deferredBugs` (a JSON array of strings, `[]` when none), `packages` (a JSON array of package names) and `newPackages` (the packages npm does not know yet, `[]` when none).

If the repository cannot be cloned, write nothing.
