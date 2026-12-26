Search the folder repo for every file that documents how code should be written, and return their paths relative to repo in foundFiles. Return in namedDocs the paths of the files named CODING_STANDARDS.md or CONTRIBUTING.md that exist ([] when none does): each must also be in foundFiles.

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the repository under review; every git command runs in it.

## What to produce

- Return the variable `foundFiles` through `submit_outputs`: The standards files as the review lead returns them, before the check. A JSON list of strings.
- Return the variable `namedDocs` through `submit_outputs`: The paths of the CODING_STANDARDS.md and CONTRIBUTING.md files that exist, possibly none. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `standardsListed`: The review lead's list of standards files passed the check. It needs `foundFiles`. The run checks: `has(outputs.namedDocs) && outputs.namedDocs.all(d, d in outputs.foundFiles)`.
  - `nothingDocumented`: The review lead found no file documenting standards.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
