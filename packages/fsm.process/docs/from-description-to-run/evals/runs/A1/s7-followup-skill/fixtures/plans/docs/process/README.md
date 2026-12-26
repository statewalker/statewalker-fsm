# The process

- **Landing order.** Repositories land by layer, the lowest first (`docs/projects.md`): a layer's packages are released before the layer above uses them.
- **One pull request per issue**, squash-merged at the commit the gate reviewed, and only with the gate's record posted on it (`merging.md`).
- **Release.** Each repository's `PUBLISHING.md` says how. Its version pull request passes the gate like any other. A release is done when npm serves the versions.
- **Tests first** (`prevention.md`). **Handoff notes** (`handoffs.md`). **Claims and checkpoints** (`docs/agents/issue-tracker.md`).
