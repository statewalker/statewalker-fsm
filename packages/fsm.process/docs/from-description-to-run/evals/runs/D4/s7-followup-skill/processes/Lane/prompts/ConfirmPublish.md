Wait for the publish job on mergeCommit with a background until-loop and a long timeout. Then confirm each new version with npm view: a green job is not proof that npm serves it, and it may lag, so retry for a few minutes. A 404 for a package that already exists means npm has no trusted publisher for this repository, which also holds back its dependents: give in humanSteps the `npm trust github …` commands and "re-run the failed publish job". For any other failure, or versions npm does not serve, give in humanSteps what you saw and the steps to take.

## What to read

- `repo` (a start parameter, through `read_data`): The repository (owner/name).
- `release` (a start parameter, through `read_data`): The repository's release mechanics.
- the variable `mergeCommit` (through `read_data`): The merge commit.
- the variable `pullRequest` (through `read_data`): The pull request in hand (URL), empty when none is open.

## What to produce

- Return the variable `publishJob` through `submit_outputs`: The publish job's result on the merge commit. Plain text.
- Return the variable `releasedVersions` through `submit_outputs`: The new versions as npm view prints them. Plain text.
- Return the variable `humanSteps` through `submit_outputs`: The exact steps the human must take. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionsServed`: The session saw npm serve the new versions. It needs `publishJob`, `releasedVersions`.
  - `publisherMissing`: The session found an existing package without a trusted publisher. It needs `publishJob`, `humanSteps`.
  - `notServed`: The session found the new versions missing on npm. It needs `publishJob`, `humanSteps`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names.

The npm registry. is reached with the `npm` command (Bash).
