When specLocation is set, the user said where the spec is: fetch that one; when it cannot be read, claim specNotFound and say in searched that this location could not be read. Else look in this order and stop at the first found: (1) issue references in commits (`#123`, `Closes #45`, GitLab `!67`, etc.), fetched with the workflow in trackerDoc; when trackerDoc is empty, skip this and say so in searched; (2) the path in specPath, when set; (3) a spec file under `docs/`, `specs/` or `.scratch/` of the repository matching the branch name or feature. Copy the spec's contents unchanged into spec.md and name its source in specSource. When nothing is found or it cannot be read, claim specNotFound and list in searched where you looked and what failed.

## What to read

- `repository` (a start parameter, through `read_data`): The folder of the git repository under review.
- `specPath` (a start parameter, through `read_data`): The spec's path, when the user passed one; else empty.
- `trackerDoc` (a start parameter, through `read_data`): The path of the document saying how to fetch issues from the tracker; empty when no tracker was provided.
- the variable `commits` (through `read_data`): The commit list, as `git log <fixed-point>..HEAD --oneline` prints it.
- the variable `specLocation` (through `read_data`): Where the user says the spec is. It may be absent: then go on without it.

## What to produce

- Write the file `spec.md`: The originating spec's contents. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `specSource` through `submit_outputs`: Where the spec was found: an issue reference, a path or a URL. Plain text.
- Return the variable `searched` through `submit_outputs`: Where the spec was looked for, and what could not be read. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `specFound`: The coordinator's copy of the spec passed the check. It needs `spec.md`, `specSource`.
  - `specNotFound`: The coordinator found no spec it could read. It needs `searched`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

Where the issues the commits refer to live. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
