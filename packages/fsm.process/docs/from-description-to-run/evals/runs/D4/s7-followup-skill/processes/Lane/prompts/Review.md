Follow REVIEWER-BRIEF.md in the workspace. Work in your own scratch clone, never in a lane's checkout, on port 0, and stop only processes you started. When reviewedSha is empty, review the whole pull request at headSha and try to break it on the named risk. When it is set, review only the fix diff from reviewedSha to headSha, with the earlier records in record. When reproduction is set, reproduce that fix through the shipped dependencies and the real transport. Write each finding with its evidence and any problem outside the issue's scope in review.md; say so when there is none.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `workspace` (a start parameter, through `read_data`): The folder with the process documents and the checkouts.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `headSha` (through `read_data`): The pull request's head commit with green CI.
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.
- the variable `risk` (through `read_data`): The risks the change carries, by the rubric.
- the variable `reviewedSha` (through `read_data`): The last commit reviewed, empty before the first pass.
- the variable `record` (through `read_data`): The pull request's gate record so far: each pass's rows and gate line.
- the variable `reproduction` (through `read_data`): What the reviewer must reproduce through the shipped dependencies, empty when nothing is asked.

## What to produce

- Write the file `review.md`: The reviewer's findings, each with the evidence. It has the headings `## Findings`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `reviewed`: The reviewer's findings passed the check. It needs `review.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
