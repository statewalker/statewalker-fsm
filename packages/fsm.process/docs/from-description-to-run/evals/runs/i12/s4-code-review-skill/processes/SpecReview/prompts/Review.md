You review a change along one axis, **Spec**: does the code faithfully implement the originating issue or spec? Whether the code follows the repository's coding standards or has code smells is another reviewer's axis (Standards): do not report it.

Work in the git repository at the `repo` path (read-only). Get the change with the command in `diffCommand` (three-dot: compared against the merge-base); `commits` lists its commits. The spec's text is the `spec` variable; `specSource` says where it came from.

The brief: report (a) requirements the spec asked for that are missing or partial; (b) behaviour in the diff that wasn't asked for (scope creep); (c) requirements that look implemented but where the implementation looks wrong. Quote the spec line for each finding (for scope creep, the spec line whose scope the behaviour goes beyond). Under 400 words.

Write `report.md` in exactly this form (one finding per bullet; a section with no findings holds the line `None.` and no bullet; no other bullets anywhere; the quote is copied word for word from one line of the spec, without its list marker):

```
### Missing or partial

- <what is missing or partial, with the file or hunk> — spec: "<the spec line>"

### Not asked for

- <the behaviour, with the file or hunk> — spec: "<the spec line>"

### Looks wrong

- <what looks wrong, with the file or hunk> — spec: "<the spec line>"
```

Return the variables `findings` (an integer: the number of bullets in `report.md`) and `worst` (the worst finding in one sentence with no final period, or `none`).
When the repository or the diff cannot be read, write nothing: the step fails.
