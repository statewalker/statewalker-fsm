Read the variables `repo`, `commits`, and when present `specPath`, `trackerDoc` and `specAnswer` with `read_data`. Run git with `git -C <repo>`; change nothing in the repository.

Look for the spec the changes were made for, in this order, and stop at the first you find:

1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`): read the full messages (`git -C <repo> log --format=%B` over the commits listed), then fetch each referenced issue the way the tracker doc at `trackerDoc` says. Without `trackerDoc`, skip this step.
2. `specPath`, a path the user passed (relative to `repo` unless absolute).
3. A spec file under `docs/`, `specs/` or `.scratch/` in `repo` whose name matches the branch name (`git -C <repo> branch --show-current`) or the feature.
4. `specAnswer`, a path the user gave when asked (relative to `repo` unless absolute). When it is set, the steps above already found nothing: check only this path.

A file that is missing or empty is not a spec: go on to the next step.

When you find the spec, write its text to `spec.md` (read `spec.md` first if it exists: `Write` refuses to replace a file it has not read), as fetched or read, and return:
- `specSource`: the bare word `issue`, `argument`, `file` or `answer` (the step that found it);
- `specFrom`: the issue (`#12`) or the path it came from.

When nothing is found, write no file and return `specSource` `none`.
