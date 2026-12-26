When specLocation is set, the user named the spec there: fetch that path or issue (specSource user). Otherwise take the first of these that gives a spec:
1. Issue references in the commit messages (`#123`, `Closes #45`, GitLab `!67`), read in full with `git log <fixedPoint>..HEAD`, and fetched as trackerDoc (a path in repo) says (specSource commitReference). When trackerDoc is absent, go on to the next place.
2. The file at specPath, when it is set (specSource argument).
3. A spec file under `docs/`, `specs/` or `.scratch/` of repo matching the branch name or feature (specSource specFile).
Copy the spec's text into spec.md unchanged, after a line naming its issue or path. When no place gives one, claim specNotFound and say in specSearch where you looked. Return in trackerFound whether the file trackerDoc exists.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review.
- `specPath` (a start parameter, through `read_data`): The spec's path the user passed as an argument; empty when they passed none.
- `trackerDoc` (a start parameter, through `read_data`): The tracker doc, in the repository: how to fetch an issue.
- the variable `fixedPoint` (through `read_data`): The ref the diff is taken from.
- the variable `commits` (through `read_data`): The commits since the fixed point, one per line, as git log --oneline prints them.
- the variable `specLocation` (through `read_data`): Where the user says the spec is: a path or an issue. It may be absent: then go on without it.
- the file `spec.md` (`Read` it): The spec's full text, after a first line naming the issue or path it comes from. It may be absent: then go on without it.

## What to produce

- Write the file `spec.md`: The spec's full text, after a first line naming the issue or path it comes from. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `specSource` through `submit_outputs`: Where the spec was found; none when there is no spec. Exactly one of `commitReference`, `argument`, `specFile`, `user`, `none`.
- Return the variable `specSearch` through `submit_outputs`: Where the spec was looked for without success. Plain text.
- Return the variable `trackerFound` through `submit_outputs`: Whether the tracker doc exists; when false, the user is told to run the setup. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `specFound`: The spec the review lead found passed the check. It needs `spec.md`, `specSource`, `trackerFound`. The run checks: `outputs.specSource != "none"`.
  - `specNotFound`: The review lead found no spec. It needs `specSearch`, `trackerFound`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue tracker holding the originating issues. is reached with the `gh` command (Bash).
