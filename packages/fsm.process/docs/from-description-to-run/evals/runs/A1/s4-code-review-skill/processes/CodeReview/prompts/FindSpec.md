Find the originating spec of the changes: the issue, or the document, that asked for them. The repository is at the path in `repo`, outside your working folder: name it in every command (`git -C "<repo>" …`). Only read it.

Look in this order, and stop at the first source that gives a spec:

1. `issue`: the issue references in the full commit messages (`git -C "<repo>" log <fixedPoint>..HEAD --format=%B`): `#123`, `Closes #45`, GitLab's `!67`. Fetch each issue referred to by the workflow in the tracker document, the file `trackerDoc` in the repository. When `trackerDoc` is empty, no tracker is set up: this source is not found, and `ref` says so.
2. `path`: the place in `specPath`, a path in the repository, an absolute path or a URL. When it is empty, or nothing is there, this source is not found.
3. `file`: a spec file under `docs/`, `specs/` or `.scratch/` of the repository that matches the branch name or the feature the commits build. A document on another subject is not the spec.

Write the text of what you found to `spec.md`, complete and in its own words, without comments of yours. If several issues are referred to, write each one after the other.

Return:

- `tried`: one entry per source looked at, in the order above, the last one being the source found: `source` (`issue`, `path` or `file`), `ref` (the issue, path or file looked at, or why there was none) and `found`;
- `event`: `specFound` with `spec.md` written, or `specMissing` when none of the three gave a spec (then `tried` has all three, and you do not write `spec.md`).
