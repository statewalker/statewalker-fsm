Find the version pull request ("version packages") as mechanics says, and wait in the background until CI on its head is green. Check each package it releases with npm view: list in newPackages those never published. The risk is the release path (class e). Do not merge it.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `checkout` (a start parameter, through `read_data`): The lane's checkout.
- `mechanics` (a start parameter, through `read_data`): The repository's release mechanics.
- `brief` (a start parameter, through `read_data`): The lane brief.

## What to produce

- Return the variable `pullRequest` through `submit_outputs`: The address of the pull request handed back. Plain text.
- Return the variable `headSha` through `submit_outputs`: The pull request's head SHA, whose CI is green. Plain text.
- Return the variable `risk` through `submit_outputs`: The risk the change carries. Plain text.
- Return the variable `newPackages` through `submit_outputs`: The brand-new packages the version pull request would release. A JSON list of strings.
- Return the variable `filed` through `submit_outputs`: The issues filed while working on this pull request. A JSON list of strings.
- Return the variable `event` through `submit_outputs`, one of:
  - `versionHandedBack`: The lane handed back the version pull request with green CI. It needs `pullRequest`, `headSha`, `risk`. The run checks: `size(outputs.newPackages) >= 0 && size(outputs.filed) >= 0`.
  - `noVersionPr`: The lane found no version pull request to release.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
