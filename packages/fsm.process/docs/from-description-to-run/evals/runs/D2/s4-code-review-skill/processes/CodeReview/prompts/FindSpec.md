When specPlace is set, the user has said where the spec is: read it there. Otherwise look in this order and stop at the first that gives a spec: (1) the issue references in commits (`#123`, `Closes #45`, GitLab `!67`), fetched the way the document trackerDoc in repo says; (2) the file at specPath, when set; (3) a spec file under `docs/`, `specs/` or `.scratch/` in repo matching the branch name or the feature. Return the spec's contents, unchanged, in specText. If none gives a spec, list in specSearched each place you looked and what you found there, and do not write a spec yourself.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review; every git command runs in it.
- `specPath` (a start parameter, through `read_data`): The path of the spec the user passed; empty when none was passed.
- `trackerDoc` (a start parameter, through `read_data`): The path in the repository of the document saying how to reach the issue tracker; empty when none was provided.
- the variable `commits` (through `read_data`): The commit list, as git log --oneline printed it.
- the variable `specPlace` (through `read_data`): Where the user says the spec is. It may be absent: then go on without it.

## What to produce

- Return the variable `specText` through `submit_outputs`: The originating spec's contents, copied unchanged. Plain text.
- Return the variable `specSearched` through `submit_outputs`: Where the spec was looked for, one place per line. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `specFound`: The review lead found the spec. It needs `specText`.
  - `specNotFound`: The review lead found no spec. It needs `specSearched`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The tracker holding the originating issue, reached as the tracker doc says. is reached with the `gh` command (Bash).
