Find the spec (or the issue) the changes since `fixedPoint` were made for. The git repository is the
folder named by the variable `repo`; only read it (`git -C "<repo>" …`).

**When the variable `specHint` has a value**, the user said where the spec is: look there and nowhere
else. It is a path (inside the repository unless it is absolute) or an issue reference. `tried` then
has one entry, with source `answer`.

**Otherwise** look in these places, in this order, and stop at the first that holds the spec:

1. `issue`: issue references in the full commit messages (`git -C "<repo>" log "<fixedPoint>..HEAD"`),
   such as `#123`, `Closes #45` or GitLab's `!67`. Fetch each through the workflow in the tracker
   document, the file `trackerDoc` inside the repository. A reference you cannot fetch is not found.
2. `path`: the path the user passed, the variable `specPath`. Empty, or no such file: not found.
3. `file`: a spec file under `docs/`, `specs/` or `.scratch/` of the repository matching the branch
   name or the feature. A document about something else (how to use the tracker, a style guide) is
   not a spec.

Return with `submit_outputs`:

- `event`: `specFound`, or `notFound` when no place holds it
- `tried`: one entry per place you looked in, in order: `source` (`issue`, `path`, `file` or
  `answer`), `found` (true only for the last one, when it holds the spec) and `looked` (what you
  looked at there, in a few words)
- `specRef` (when found): the issue reference, such as `#123`, or the path of the file inside the
  repository; several issues are joined with commas
- `specText` (when found): the full text of the fetched issue or issues, title included, copied as
  it is; the empty string when the spec is a file of the repository, which its reader can open

Do not write a spec yourself, and do not judge the changes. When the previous visit was sent back by
the check, change only what its reason names.
