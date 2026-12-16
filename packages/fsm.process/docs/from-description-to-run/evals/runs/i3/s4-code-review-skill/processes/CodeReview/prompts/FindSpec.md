Work in the git repository at the path in `repo`. Look for the spec in this order and stop at the first hit:

1. Issue references in `commits` (`#123`, `Closes #45`, GitLab `!67`…). Fetch the issue with the workflow
   the `tracker` doc describes (it may be a path to read, or the text itself). When `tracker` is missing,
   skip this step.
2. `specPath`, when given: the file at that path in the repository.
3. A spec file under `docs/`, `specs/` or `.scratch/` whose name matches the current branch
   (`git -C <repo> branch --show-current`) or the feature the commits describe.

On a hit, copy the spec's full text to `spec.md` and set `specSource` to where it came from
(`issue #123`, or the file's path). With no hit, set `specSource` to `none` and write no `spec.md`.

If `repo` is not a readable git repository, return no outputs: the step fails.

When done: `specSource` is set; `spec.md` exists unless `specSource` is `none`.
