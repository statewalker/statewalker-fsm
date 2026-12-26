Find the spec the changes on this branch came from. Read the repository `repo`, never change it.

**When `specAnswer` is given**, the user has said where the spec is: look there and nowhere else (a
path, relative to the repository unless absolute; a URL; an issue reference, fetched as the tracker
doc says). `tried` is then one entry: `source`: `answer`, `refs`: `specAnswer` word for word.

**Otherwise** search these places in this order, and stop at the first that gives a spec:

1. `issue`: the issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`…).
   `commits` has only the subjects: read the full messages with
   `git -C '<repo>' log '<pin>..HEAD' --format='%H%n%B'`. Fetch each issue by the workflow in the
   tracker doc, the file `trackerDoc`. `refs`: the references seen, or `no reference`.
2. `argument`: the path `specPath`, when the user passed one. `refs`: that path, or `no path passed`.
3. `file`: a spec file under `docs/`, `specs/` or `.scratch/` of the repository matching the branch
   name or the feature. `refs`: the file, or `no matching file`.

A place that has nothing, or whose reference cannot be fetched, has `found`: `false`: go on to the
next. Never write a spec yourself, and never take one that is about something else.

When a place gave the spec, write its text to `spec.md`, copied in full and unchanged (several
issues: one after the other), reading `spec.md` first if it is already there. When none did, leave
`spec.md` alone.

Return:

- `event`: `found` or `notFound`
- `tried`: a list of `{ "source", "refs", "found" }`, one entry per place searched, in the order above.
  For `found` the last entry, and only it, has `found`: `true`; for `notFound` all the places are there.
