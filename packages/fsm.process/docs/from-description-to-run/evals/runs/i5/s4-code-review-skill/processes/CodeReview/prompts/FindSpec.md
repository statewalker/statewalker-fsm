The repository is the folder named in `repo` (run git with `git -C <repo> …`). Look for the originating spec in this order, and stop at the first that gives one:

1. Issue references in `commits` (`#123`, `Closes #45`, GitLab `!67`). Fetch each issue as the tracker doc named in `tracker` says. When `tracker` is not given, skip this step. When `tracker` is given but the file cannot be read, write nothing and stop (the step fails).
2. The path in `specPath`, relative to the repository, when given. A file that exists there is the spec, even when it is empty.
3. A spec file under `docs/`, `specs/` or `.scratch/` in the repository whose name matches the branch name (`git -C <repo> branch --show-current`) or the feature.

When you find the spec, copy its text verbatim to `spec.md` and set `specSource` to where it came from (`issue #12`, or the path relative to the repository). When nothing is found, set `specSource` to `none` and write no `spec.md`.

Always set `searchedRound` to the value of `specRound`. Do not change the repository.
