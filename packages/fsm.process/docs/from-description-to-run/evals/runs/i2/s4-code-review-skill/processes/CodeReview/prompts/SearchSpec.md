Look for the originating spec of the change, in this order, and stop at the first hit:

1. Issue references in `commitList` (`#123`, `Closes #45`, GitLab `!67`…): fetch the issue with the
   workflow the tracker doc (`tracker`, a path in the repo) describes.
2. `specPath`, when it is not empty.
3. A spec file under `docs/`, `specs/` or `.scratch/` of `repo` whose name matches the branch name
   (`git -C <repo> branch --show-current`) or the feature.

Found: `specSearch` = `found`, and `specSource` = the issue reference (as the tracker names it) or
the repo-relative file path. Nothing: `specSearch` = `notFound`, `specSource` left unset.
