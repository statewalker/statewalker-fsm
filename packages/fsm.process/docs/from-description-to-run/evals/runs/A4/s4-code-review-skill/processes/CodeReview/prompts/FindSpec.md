Find the spec the changes come from. Only read the repository at `repo` and the tracker; change nothing in them.

When `specHint` has a value, the user has said where the spec is: look there and nowhere else (`source`
`asked`). It may be a path in the repository, an absolute path or an issue reference.

Otherwise look in this order, and stop at the first place that holds a spec:

1. `issue`: issue references in the full commit messages (`git -C <repo> log "<point>..HEAD"`; `#123`,
   `Closes #45`, GitLab `!67`). Fetch each the way the document at `trackerDoc` says.
2. `path`: `specPath`, when it has a value (relative to `repo` unless absolute).
3. `file`: a spec file under `docs/`, `specs/` or `.scratch/` of the repository matching the branch name or
   the feature. When none matches, record one entry, `ref` the folders searched.

When a place holds the spec, write its full text to `spec.md`, unchanged: no summary, no comment of yours.
A document about something else is not the spec. When no place holds one, write no file; never write a spec
yourself.

Return the variables:

- `tried`: one entry per place looked at, in the order you looked: `source` (`issue`, `path`, `file` or
  `asked`), `ref` (the issue reference or the path), `found` (true for the one place `spec.md` comes from).
- `event`: `specFound` or `specMissing`.
