Look for the originating spec, in this order, and stop at the first that gives one:

1. Issue references in `commits` (`#123`, `Closes #45`, GitLab `!67`…), fetched with the workflow in `request.trackerDoc`. Skip this when `request.trackerDoc` is empty.
2. The path in `specAnswer` (the user's answer when asked), else the path in `request.specPath`.
3. A spec file under `docs/`, `specs/` or `.scratch/` whose name matches the branch name or the feature.

When done, `specSource` names where the spec came from (`issue #N`, `path <p>`, `file <p>`), and `spec` holds its text; or `specSource` is `none` and `spec` is empty.
