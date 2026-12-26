Read the variables `repo`, `commits`, `tracker`, `specPath` and `specAnswer`. Change nothing in the repository or the tracker.

When `specAnswer` is set, the user told where the spec is: look only there (a path, relative to `repo` unless absolute; a URL; or an issue, fetched as the `tracker` document says). `tried` then has one entry, `place`: `answer`, `ref`: what the user gave.

Otherwise look in this order and stop at the first place holding the spec:

1. `commits`: issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`…). Read the full messages with `git -C "<repo>" show -s --format=%B <id>` for each commit. Fetch the issue by the workflow in the `tracker` document (its relative paths start at `repo`). When `tracker` is absent, fetch nothing: enter this place as not found, `ref`: `no issue tracker provided`.
2. `argument`: the path in `specPath`, when it is not empty (relative to `repo` unless absolute). Skip this entry when it is empty.
3. `files`: a spec file under `docs/`, `specs/` or `.scratch/` of the repository whose name or subject matches the branch name (`git -C "<repo>" branch --show-current`) or the feature the commits describe. A file about something else is not the spec.

Return `tried`: one entry per place looked at, in that order, `{ place, ref, found }`; `ref` is the issue, path or URL found, or in a few words what was looked at; only the last entry may have `found`: true.

- Found: write the spec's full text, as it is, to `spec.md` (read the file first if it exists), and return `event`: `found`.
- Nothing found: write no file and return `event`: `notFound`. Never write a spec of your own from the diff.

When the previous visit was sent back by a check, follow its reason.
