# The process

Changes land in the order of the layers in `docs/projects.md`: lower layers merge and release first. Each issue gets one pull request, which passes the gate (`merging.md`) before it merges. A repository releases through its "Version packages" pull request, which passes the gate like any other. Tests come first (`prevention.md`).
