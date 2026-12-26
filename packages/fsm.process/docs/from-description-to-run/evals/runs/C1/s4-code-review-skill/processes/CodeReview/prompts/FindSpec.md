Read the variables `repo`, `trackerDoc`, `commits`, `fixedPoint`, `specPath` and `specAnswer` with `read_data` (the last two may be absent). Only read the repository and the tracker: change nothing.

**When `specAnswer` is given**, the user has named the place of the spec: a path (absolute or relative to `repo`), an issue reference or a URL. Read or fetch it there and nowhere else; this is the source `user`.

**Otherwise** look in this order, and stop at the first source that holds a spec:

1. `issue`: issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.). Read the full messages, not only the lines of `commits`: `git -C "<repo>" log "<fixedPoint>..HEAD"`. Fetch each referenced issue by the workflow `trackerDoc` describes. Several issues together are the spec.
2. `argument`: the path in `specPath`, when one is given.
3. `file`: a spec file under `docs/`, `specs/` or `.scratch/` of `repo` matching the branch name (`git -C "<repo>" branch --show-current`) or the feature.

A source that is absent or cannot be read (no reference, an issue that cannot be fetched, a path that does not exist) holds no spec: note it and go on to the next.

Return the variables:

- `event`: `specFound` or `specNotFound`.
- `tried`: one entry per source searched, in the order searched, `{ "source": "issue" | "argument" | "file" | "user", "found": true | false, "detail": "<one sentence: what was looked at and what was there>" }`. The search stops at the first source found, so only the last entry can have `found` true.
- `specLocation`: the absolute path of a spec file; for issues their references (`#45, #46`), for a URL the URL; `""` when not found.
- `specText`: the full contents fetched from the tracker or the URL, word for word; `""` for a file, which the reviewer reads itself, and when not found.

When the last visit was sent back, correct only what its reason names.
