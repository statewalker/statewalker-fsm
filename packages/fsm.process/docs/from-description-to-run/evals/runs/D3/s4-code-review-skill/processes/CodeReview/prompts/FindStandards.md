List in namedStandards every CODING_STANDARDS.md and CONTRIBUTING.md in repo. List in standardsFiles these and every other file documenting how code should be written. Give paths relative to repo; either list is empty when the repository documents nothing.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review.

## What to produce

- Return the variable `namedStandards` through `submit_outputs`: The CODING_STANDARDS.md and CONTRIBUTING.md files that exist in the repository, possibly none. A JSON list of strings.
- Return the variable `standardsFiles` through `submit_outputs`: The paths of every file documenting how code should be written, possibly none. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `standardsListed`: The review lead's list of standards files passed the check. The run checks: `has(outputs.namedStandards) && has(outputs.standardsFiles) && outputs.namedStandards.all(f, outputs.standardsFiles.exists(s, s == f))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
