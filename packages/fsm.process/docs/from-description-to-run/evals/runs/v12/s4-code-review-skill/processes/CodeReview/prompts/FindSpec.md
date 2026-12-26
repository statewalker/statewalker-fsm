Look for the originating spec of the change.

Read with `read_data` the variables `repository`, `commits`, `specPath`, `request` and `issueTracker`. Only read the repository and the tracker: change nothing in either.

Look in this order and stop at the first source that has a spec:

1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, etc.; read the full messages with `git log` when the one-line list is not enough). Fetch them with the workflow written in the tracker doc, `<repository>/<issueTracker>`.
2. A path the user passed as an argument: `specPath`, or one named in `request`.
3. A spec file under `docs/`, `specs/` or `.scratch/` of the repository matching the branch name (`git -C <repository> branch --show-current`) or the feature. The tracker doc itself is not a spec.

Do not ask anyone and do not write a spec yourself from the commit messages: when the three sources give nothing, the user is asked next.

Outputs:

- `event`: `found` or `notFound`.
- `spec`: when `found`, the spec's path (a file, as an absolute path) or the fetched contents (an issue: its title, body and relevant comments); leave it unset when `notFound`.

## How the previous visit ended

When your last answer was sent back, change only what the reason names.

Done when `spec` holds the path or the fetched contents of the spec from the first source in the order that has one.
