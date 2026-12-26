Find the spec the changes in `repo` were made for. Only read the repository and the tracker: change
nothing there.

When the variable `specAnswer` is set, the user has told you where the spec is: look there and
nowhere else, as the only entry of `tried`, its `place` being `answer`.

Otherwise search these places in this order, and stop at the first one that holds the spec:

1. `issue`: the issues the commit messages reference (`#123`, `Closes #45`, GitLab `!67`). `commits`
   lists the commits; read their full messages with `git -C "<repo>" log -1 --format=%B <hash>`.
   Fetch the issues the way the document at `trackerDoc` says. When `trackerDoc` is empty, skip this
   place and leave it out of `tried`.
2. `argument`: the path in `specPath`, relative to the repository's root unless absolute. When
   `specPath` is empty, leave it out of `tried`.
3. `file`: a file under `docs/`, `specs/` or `.scratch/` of the repository matching the branch name
   (`git -C "<repo>" rev-parse --abbrev-ref HEAD`) or the feature the commits are about.

A file documenting how code should be written is not a spec, and neither is one about another feature.

When a place holds the spec, copy its contents as they are into `spec.md` (several issues: one after
the other). Read `spec.md` first if it exists already. When none does, write no file.

Return the variables:

- `event`: `specFound` or `notFound`;
- `tried`: one entry per place searched, in order: `place` as named above, `what` you looked at (the
  issue references, such as `#123`, or "no issue reference in the commits"; the path; the folders, or
  the path of the file found there), and `found`, true only for the one whose contents are in `spec.md`.
