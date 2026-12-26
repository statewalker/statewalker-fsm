Find the spec that the changes under review come from. Only read: change nothing in the repository or the tracker.

**When `namedSpec` has a value**, the user has said where the spec is: look only there (a path in `repo` or on this machine, an issue reference fetched as `tracker` says, or a URL). `tried` then has one entry, with source `named`.

**Otherwise** look in this order and stop at the first source that yields a spec:

1. `commits`: the issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, …). `commits` holds only the subjects, so read the full messages with `git -C '<repo>' log '<fixedPoint>..HEAD'`. Fetch each issue by the workflow in the tracker document `tracker` (a path to read, or the text itself). An issue that cannot be fetched yields nothing; several fetched issues together are the spec.
2. `path`: the path `specPath`, when it has a value (relative to `repo` unless absolute). Skip this source when it has none.
3. `file`: a file under `docs/`, `specs/` or `.scratch/` of `repo` that matches the branch name (`git -C '<repo>' branch --show-current`) or the feature the commits build. When several match, take the one that matches best. A file that does not plausibly describe these changes is no match.

Return the variables:

- `event`: `specFound`, or `nothingFound` when no source yielded a readable spec;
- `tried`: one entry per source looked at, in that order, `{ "source": "commits" | "path" | "file" | "named", "ref": …, "found": true | false }`; `ref` names the issues, the path or the folders looked at. Only the last entry can be found;
- `specSource`: the source of the found entry, or `none`;
- `spec`: the full path of the spec file, or the fetched contents of the issue or page, whole and unchanged; an empty string when nothing was found.
