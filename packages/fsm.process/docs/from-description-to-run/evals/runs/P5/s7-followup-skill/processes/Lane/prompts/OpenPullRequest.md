Push the session branch. When pullRequest is 0, open a pull request against main with the title and text of pr.md; otherwise the push updates that pull request: open no other. Return its number.

## What to read

- `checkout` (a start parameter, through `read_data`): The path of the repository's checkout.
- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `branch` (a start parameter, through `read_data`): The session branch: the one branch name every lane uses in its repository.
- the file `pr.md` (`Read` it): The pull request's title line and text.
- the variable `pullRequest` (through `read_data`): The number of the issue's pull request; 0 before it is opened.

## What to produce

- Return the variable `pullRequest` through `submit_outputs`: The number of the issue's pull request; 0 before it is opened. A whole number.
- Return the variable `event` through `submit_outputs`, one of:
  - `opened`: The lane's pull request is open. It needs `pullRequest`. The run checks: `outputs.pullRequest > 0 && (vars.pullRequest == 0 || outputs.pullRequest == vars.pullRequest)`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
