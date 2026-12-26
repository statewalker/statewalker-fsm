Order the issues of `eligibleIssues` into lanes. A lane is one repository's issues, worked strictly in
sequence.

Read the project table in `docs/projects.md`, and the landing order in `docs/process/README.md`.

- One lane per repository. Set its `layer` from the project table, lower numbers for lower layers. A
  repository the table does not list goes above every listed layer.
- List the lanes by rising `layer`, so lower layers merge and release first.
- Within a lane, order the issues: bugs before features; then an issue that another one builds on before
  that other one; then by issue number.
- For each issue copy `issue`, `title`, `kind`, `buildsOn` and `notes` from `eligibleIssues`. Keep `buildsOn`
  even when empty.

Put every issue in exactly one lane, and add none. Return `lanes` and `event`: `lanesOrdered`, with
`orderBlockedBy` empty. When the project table could not be read, say what failed in `orderBlockedBy`.
