Find the originating spec of the change under review. The git repository is at the `repository`
variable's path: run git as `git -C <repository> …`, and resolve a relative `trackerDoc` or
`specPath` against it. Change nothing there, and nothing in the issue tracker.

First collect the issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`,
etc.). Read each commit of `commits` in full, body included:
`git -C <repository> log -1 --format=%B <sha>`. Return every reference, as written (`#123`, `!67`),
each once, in `references`.

Then try these sources in order, and stop at the first that gives a spec.

1. **The referenced issues.** Read the tracker doc (`trackerDoc`) and fetch each referenced issue by
   the workflow it describes. Each one that cannot be fetched goes in `failedFetches` as
   `{ "issue": "<the reference as in references>", "reason": "<why, one sentence>" }`. When no
   `trackerDoc` was given, fetch none: put every reference in `failedFetches` with the reason
   `no issue tracker was provided`. When the tracker doc cannot be read, put every reference there
   with that reason. When at least one issue was fetched, that is the spec: `source` `issue`,
   `reference` the fetched references (comma-separated), `contents` the fetched issues' titles and
   bodies in full, one after another.
2. **The path the user passed** (`specPath`), when one was passed. When it names a readable file:
   `source` `argument`, `reference` and `path` both `specPath` exactly as given. When it names no
   readable file, set `specPathUnreadable` to true and go on.
3. **A spec file** under `docs/`, `specs/` or `.scratch/` of the repository matching the branch name
   (`git -C <repository> rev-parse --abbrev-ref HEAD`) or the feature the commits describe. A doc
   about something else (coding standards, the tracker doc itself) is not a spec. When one matches:
   `source` `file`, `reference` and `path` its path relative to the repository (`specs/checkout.md`).

Return through `submit_outputs`:

- `event`: `specSettled` when a source gave a spec, else `specMissing`;
- `references`: the list above, `[]` when the messages reference no issue;
- `failedFetches`: the list above, `[]` when every fetch worked or nothing was referenced;
- `specPathUnreadable`: true only when a `specPath` was passed that names no readable file, else false;
- `candidate`: with `specSettled` only, `{ "source", "reference" }` plus `contents` (issue) or `path`
  (argument, file). Do not ask the user and do not invent a spec: `specMissing` is a normal result.
