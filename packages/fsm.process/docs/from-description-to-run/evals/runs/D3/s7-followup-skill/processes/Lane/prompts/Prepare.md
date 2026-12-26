In the cloud, attach the repository with `add_repo` and `access: "push"`, clone it and register it; an existing checkout under repos/ in the workspace serves. List its deferred bugs. Note its release mechanics from its own PUBLISHING.md or ci.yml: the version pull request, the publish job, how a first publish works. Return the checkout's path.

## What to read

- `repo` (a start parameter, through `read_data`): The repository, owner/name.
- `workspace` (a start parameter, through `read_data`): The folder holding the process documents (docs/), the skill's templates (skill/) and the checkouts (repos/).
- `issues` (a start parameter, through `read_data`): Its issues, in order.

## What to produce

- Return the variable `checkout` through `submit_outputs`: The path of the repository's checkout. Plain text.
- Write the file `repository.md`: The repository's deferred bugs and release mechanics. It has the headings `## Deferred bugs`, `## Release mechanics`. Read it first when it exists (Write refuses to replace a file you have not read).
- Return the variable `event` through `submit_outputs`, one of:
  - `prepared`: The session's repository notes passed the check. It needs `checkout`, `repository.md`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The repositories, issues, pull requests and CI runs on GitHub. is reached with the `gh` command (Bash).
