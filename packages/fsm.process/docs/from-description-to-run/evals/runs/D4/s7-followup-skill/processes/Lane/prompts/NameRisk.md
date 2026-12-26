Read the pull request's diff and name the risks it carries by the rubric in docs/process/merging.md: identity and credentials, revocation, storage formats (class c), published APIs (class b), the release path (class e), production deploys. Say so when it carries none of them.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `workspace` (a start parameter, through `read_data`): The folder with the process documents and the checkouts.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.
- the variable `ticket` (through `read_data`): The issue in hand; for a release, the version pull request.
- the variable `note` (through `read_data`): The note on the issue in hand.

## What to produce

- Return the variable `risk` through `submit_outputs`: The risks the change carries, by the rubric. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `riskNamed`: The session named the change's risk. It needs `risk`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.
