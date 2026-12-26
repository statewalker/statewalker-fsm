Look for the spec the changes under review come from. Read the `repo`, `commits`, `trackerDoc`
and `specPath` variables. Change nothing in the repository or the tracker.

Look in this order, and stop at the first place that has a spec:

1. **Issue references in the commit messages** (`#123`, `Closes #45`, GitLab `!67`, etc.). `commits`
   shows only the subjects: read each commit's full message in the folder `repo`
   (`git show -s --format=%B <id>`). Fetch every
   issue referred to, by the workflow `trackerDoc` describes. When several state what the change
   must do, together they are the spec. An issue that cannot be fetched is noted (`notFetched`) and
   the search goes on.
2. **The path the User passed**, `specPath`, when it is given (relative to `repo` unless absolute).
3. **A spec file** under `docs/`, `specs/` or `.scratch/` of `repo` matching the branch name or the
   feature. When you are not sure that a file is the spec of this change, do not take it: the User
   is asked instead.

Return the variables:

- `event`: `specFound`, or `specNotFound` when no place has a spec.
- `spec`: for an issue, its fetched contents, starting with its number and title; for a file, its
  absolute path; `""` when none was found.
- `tried`: every issue, path or file you looked at, in order, as
  `{ "place": "issue" | "path" | "file", "ref": "<#number, path>", "result": "found" | "notFetched" | "notASpec" }`:
  `notFetched` when it could not be fetched or read, `notASpec` when it was read and is not the spec
  of this change. `[]` when there was nothing to look at.
