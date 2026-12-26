Read the variables `repo`, `commitList`, `branch`, `trackerDoc`, `specPath` and `userSpecPath` with `read_data` (`specPath` and `userSpecPath` may be absent). Run every command on the repository by its path (`git -C <repo> …`); a relative spec path is relative to `repo`.

Look for the originating spec in this order, and stop at the first found:

1. **An issue referenced in the commit messages** (`#123`, `Closes #45`): read the full messages (`git -C <repo> log <first commit's parent>..HEAD --format=%B`, or `git -C <repo> show -s --format=%B <sha>` per line of `commitList`). Fetch the issue with the workflow `trackerDoc` describes (read that file), naming the repository as it says. `specSource`: `issue`, `specFrom`: `#<number>`.
2. **The path the user passed**, `specPath`, when it is set and the file exists. `specSource`: `argument`, `specFrom`: the path.
3. **A spec file under `docs/`, `specs/` or `.scratch/`** of the repository whose name matches the branch name (its last segment, `feature/search` → `search`) or the feature the commits describe. `specSource`: `file`, `specFrom`: the path from the repository root.
4. **The path the user answered**, `userSpecPath`, when it is set and the file exists. `specSource`: `answer`, `specFrom`: the path.

When one is found, write `spec.md` (read it first if it exists: `Write` refuses to replace a file it has not read) holding the spec's text exactly as found (for an issue: as the tracker prints it).

Return the variables `specSource` (one of `issue`, `argument`, `file`, `answer`, `none`) and `specFrom`. When none is found, return `specSource` as `none` and write nothing.
