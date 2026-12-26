Find the spec these changes come from. The git repository is `repo`, an absolute path outside your folder; only read it. The changes are the commits `<point>..HEAD`.

Try the places in this order. Stop at the first that holds the spec:

1. **`commits`**: issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67` and the like). Read the full messages, not only their first lines: `git -C <repo> log '<point>..HEAD' --format=%B`. Fetch what they refer to by the workflow in the tracker document `trackerDoc` (when it is a relative path, it is under `repo`). A reference you cannot fetch holds no spec.
2. **`argument`**: the place the user gave, `specPath`. It is usually a path (absolute, or relative to `repo`); an issue reference is fetched as in 1, a URL is fetched. When it is `""`, there is nothing to try.
3. **`files`**: a spec file under `docs/`, `specs/` or `.scratch/` of `repo` whose name or subject matches the branch name (`git -C <repo> branch --show-current`) or the feature the commits make. A document on another subject is no spec of these changes.

When a place holds the spec, write `spec.md` with its whole text as it stands there, neither summarised nor corrected (an issue: its title, body and comments; several issues: one after the other). When `spec.md` is already there, read it before you replace it. When no place does, do not write `spec.md`: never write a spec of your own from the diff.

Return the variables:

- `event`: `found` or `noneFound`;
- `searched`: one entry per place tried, in the order above, `{ "place": "commits" | "argument" | "files", "candidate": "<what you tried>", "found": true | false }`. `candidate` is the reference, path or URL (several joined by `, `), `""` when the place offered nothing to try. When found, the last entry is the place that held the spec, the only one with `"found": true`; when none was found, all three entries are there.
