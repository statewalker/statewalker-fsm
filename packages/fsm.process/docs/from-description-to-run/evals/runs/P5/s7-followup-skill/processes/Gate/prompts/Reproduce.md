At commit head, reproduce what evidenceAsked names through the shipped dependencies and the production path. Work in your own scratch clone, never in the checkout; use port 0; stop only processes you started yourself, never by name. Return the whole text of findings, completed or corrected with what you saw.

## What to read

- `repository` (a start parameter, through `read_data`): The repository, owner/repo.
- `pullRequest` (a start parameter, through `read_data`): The pull request's number.
- the variable `evidenceAsked` (through `read_data`): What the reviewer must reproduce through the shipped dependencies.
- the variable `findings` (through `read_data`): The reviewer's findings, each with where it is, how it was reproduced and the evidence; says so when there are none.
- the variable `head` (through `read_data`): The head commit of the pull request: the one handed back, then the one the last fixes made.

## What to produce

- Return the variable `findings` through `submit_outputs`: The reviewer's findings, each with where it is, how it was reproduced and the evidence; says so when there are none. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `reproduced`: The reviewer's completed findings passed the check. It needs `findings`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The issue trackers, pull requests and CI of the repositories, reached with gh. is reached with the `gh` command (Bash).
