Search the whole repository repo and return the paths, relative to it, in foundFiles.

## What to read

- `repo` (a start parameter, through `read_data`): The path of the repository under review, checked out at HEAD.

## What to produce

- Return the variable `foundFiles` through `submit_outputs`: The paths the search returned. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `standardsFound`: The coordinator's list of standards files passed the check. It needs `foundFiles`. The run checks: `size(outputs.foundFiles) > 0`.
  - `noStandards`: The coordinator found no file documenting standards.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.
