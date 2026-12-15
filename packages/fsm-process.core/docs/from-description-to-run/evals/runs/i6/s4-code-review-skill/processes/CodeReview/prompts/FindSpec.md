Find the originating spec of the change in the git repository at `repo`. Look in this order and stop at the first spec you can read:

1. Issue references in the commit messages in `commits` (`#123`, `Closes #45`, GitLab `!67`, …): fetch each referenced issue as the tracker doc in `tracker` says. An issue the tracker does not hold is not a spec.
2. `specPath`, when set: a path relative to the repository.
3. `specHint`, when set: where the user said the spec is (a path relative to the repository).
4. A spec file under `docs/`, `specs/` or `.scratch/` in the repository whose name matches the branch name (`git -C <repo> branch --show-current`) or the feature.

When found: `specStatus` = `found`, `spec` = an object `{ "source": "<issue #n, or the path>", "text": "<the spec's full text>" }`.
When nothing is found: `specStatus` = `notFound`, `specMissReason` = one sentence naming what you looked for (and, when `specHint` is set and no file is there, say "<specHint> does not exist in the repository").

Always set `foundRound` to the number in `specRound`. If the repository or the tracker cannot be read at all, write nothing.
