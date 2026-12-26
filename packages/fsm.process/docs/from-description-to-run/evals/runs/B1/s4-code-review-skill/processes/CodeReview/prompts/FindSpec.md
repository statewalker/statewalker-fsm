Find the spec these changes were made for, in the repository `repo`. Only read it: change nothing there.

When `specPlace` is given, the user has said where the spec is (a path, an issue reference, a URL):
look there and nowhere else, as the place `user`.

Otherwise try these places in this order, and stop at the first one that holds the spec:

1. `commits`: the issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`…). Read
   the full messages of the commits listed in `commits` (`git -C "<repo>" log -1 --format=%B <sha>`),
   and fetch what they reference by the workflow in the tracker's doc, `tracker` (a path, absolute or
   relative to `repo`). A reference that cannot be fetched is not found.
2. `argument`: the path the user passed, `specPath`, absolute or relative to `repo`.
3. `files`: a spec file under `docs/`, `specs/` or `.scratch/` of `repo` whose name matches the branch
   (`git -C "<repo>" branch --show-current`) or the feature the commits describe.

Write the spec to `spec.md` as you found it, whole and unchanged (copy the file, or write the issue's
text): no summary, no comment of yours. When several references of one place make up the spec, put
their texts one after the other. When nothing is found, do not write `spec.md`: never write a spec
yourself from the code or the commit messages.

Return:

- `event`: `found` or `notFound`.
- `searched`: one entry per place tried, in order, ending at the one that holds the spec:
  `{ "place": "commits", "candidate": "#12", "found": true }`. `candidate` is what you tried there
  (several separated by commas), `""` when the place had nothing to try.
