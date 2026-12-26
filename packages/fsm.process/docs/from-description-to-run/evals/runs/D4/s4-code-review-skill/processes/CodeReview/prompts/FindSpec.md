When specPointer is set, the user has said where the spec is: fetch that one. Otherwise look in this order and stop at the first that gives a spec: 1. issue references in commits (`#123`, `Closes #45`, GitLab `!67`), fetched the way the document trackerDoc in repo says; 2. the path specPath, when not empty; 3. a spec file under docs/, specs/ or .scratch/ of repo matching branch or the feature. Return in spec: a first line `Source: <issue or path>`, then the spec's contents, unchanged. When nothing is found, say in specNote where you looked.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the repository under review, checked out at HEAD.
- `trackerDoc` (a start parameter, through `read_data`): The path, in the repository, of the document saying how to use the issue tracker; empty when none was provided.
- `specPath` (a start parameter, through `read_data`): The path of the spec, when the user passed one; else empty.
- the variable `commits` (through `read_data`): The commit list as the log command prints it, with each commit's full message where it says more.
- the variable `branch` (through `read_data`): The name of the branch under review.
- the variable `specPointer` (through `read_data`): Where the user says the spec is. It may be absent: then go on without it.

## What to produce

- Return the variable `spec` through `submit_outputs`: The originating spec: a first line `Source: <issue or path>`, then its contents. Plain text.
- Return the variable `specNote` through `submit_outputs`: Where the spec was looked for without finding it. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `specFound`: The coordinator's copy of the spec passed the check. It needs `spec`. The run checks: `outputs.spec.startsWith("Source: ")`.
  - `specNotFound`: The coordinator found no spec. It needs `specNote`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue tracker holding the originating issues. is reached with the `gh` command (Bash).
