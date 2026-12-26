Follow brief, and docs/process/prevention.md in workspace: tests first, through the production path. Work in checkout, on newBranch when set, else branch. Restart that branch from origin/main only after its previous pull request has merged, never over an open one. Push it with --force-with-lease; where refused, merge the previous pull request's squashed head instead. Open the pull request for issue and wait for CI with a background until-loop and a long timeout. On a CI flake re-run only the failed jobs and file the flake in the project's tracker, never with a retry inside a test or an empty commit; if it also fails on main and skips a deploy, raise it on its issue. File a problem outside the issue's scope as a new issue after a duplicate check; never fix it here. Use port 0 and stop only processes you started. Name the risk: identity and credentials, revocation, storage formats, published APIs, the release path, production deploys, or none. When the issue needs a lower layer's change that is not released yet, open no pull request: name that change in awaited.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `checkout` (a start parameter, through `read_data`): The lane's checkout.
- `branch` (a start parameter, through `read_data`): The session branch.
- `brief` (a start parameter, through `read_data`): The lane brief.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents and briefs.
- the variable `issue` (through `read_data`): The issue being worked.
- the variable `newBranch` (through `read_data`): The other branch name the human gave. It may be absent: then go on without it.

## What to produce

- Return the variable `pullRequest` through `submit_outputs`: The address of the pull request handed back. Plain text.
- Return the variable `headSha` through `submit_outputs`: The pull request's head SHA, whose CI is green. Plain text.
- Return the variable `risk` through `submit_outputs`: The risk the change carries. Plain text.
- Return the variable `filed` through `submit_outputs`: The issues filed while working on this pull request. A JSON list of strings.
- Return the variable `awaited` through `submit_outputs`: The lower layer's unreleased change the issue needs. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `fixHandedBack`: The lane handed back the issue's pull request with green CI. It needs `pullRequest`, `headSha`, `risk`. The run checks: `size(outputs.filed) >= 0`.
  - `releaseAwaited`: The lane found that the issue needs a lower layer's unreleased change. It needs `awaited`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, their issues, pull requests and CI. is reached with the `gh` command (Bash), on the resource the start parameter `workspace` names. When it cannot be reached, write nothing and return no event.

The package registry that serves the released versions. is reached with the `npm` command (Bash). When it cannot be reached, write nothing and return no event.
