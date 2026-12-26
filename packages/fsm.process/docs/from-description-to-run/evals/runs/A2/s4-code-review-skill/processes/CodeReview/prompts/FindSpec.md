Find the spec the changes under review come from: the issue, ticket or document that asked for them.
Only read: change nothing in the repository and nothing in the issue tracker.

**When the `specAnswer` variable is given and not empty**, the user has said where the spec is. Look
only there (a path, absolute or relative to `repo`; an issue reference, fetched as the document at
`trackerDoc` says; a URL). `tried` then has one entry, with `place` = `answer`.

**Otherwise** look in these places, in this order, and stop at the first that holds the spec:

1. `issue`: the issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`, and the
   like). `commits` holds only the first lines; read the whole messages with
   `git -C '<repo>' log '<fixedPoint>..HEAD'`. Fetch each issue referred to by following the document at
   `trackerDoc` (Read it first). Several issues are one entry: `spec.md` holds them all.
2. `argument`: the path in `specPath`, only when it is not empty (absolute, or relative to `repo`).
3. `file`: a spec file under `docs/`, `specs/` or `.scratch/` of the repository whose name or subject
   matches the branch name or the feature the commits describe. A file that merely lies there is not
   the spec.

When a place holds the spec, write its full text to `spec.md`, copied as it is: no summary, nothing
added. Read a `spec.md` that is already there before rewriting it.

Return the variables:

- `event`: `specFound` when a place held the spec, `specNotFound` when none did. Never make up a spec.
- `tried`: one entry per place you looked in, in that order, the one that held the spec last:
  - `place`: `issue`, `argument`, `file` or `answer`;
  - `ref`: what you looked at (`#12`, a path, a URL; `no reference` when the commit messages have none;
    the folders searched when no file matched);
  - `found`: `true` only for the place that held the spec;
  - `note`: a few words: what the spec is about, or why there was nothing (`the file does not exist`).
