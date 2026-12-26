Search the repository for every file that documents how code should be written. Return in conventionalFiles the path of every `CODING_STANDARDS.md` and `CONTRIBUTING.md` that exists, and in standardsFiles the paths of all standards files, those included. Return an empty list when there is none.

## What to read

- `repository` (a start parameter, through `read_data`): The folder of the git repository under review.

## What to produce

- Return the variable `conventionalFiles` through `submit_outputs`: Every CODING_STANDARDS.md and CONTRIBUTING.md path in the repository, possibly none. A JSON list of strings.
- Return the variable `standardsFiles` through `submit_outputs`: The paths of the files documenting how code should be written, possibly none. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `standardsListed`: The coordinator's list of standards files passed the check. The run checks: `has(outputs.conventionalFiles) && has(outputs.standardsFiles) && outputs.conventionalFiles.all(f, f in outputs.standardsFiles)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

Where the issues the commits refer to live. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
