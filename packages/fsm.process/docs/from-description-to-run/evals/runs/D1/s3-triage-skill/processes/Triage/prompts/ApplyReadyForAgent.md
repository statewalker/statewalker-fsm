With the tracker's CLI: post comment.md as it is, when it exists; leave exactly one category and one state label on the item, those labelMapping gives for category and ready-for-agent, removing other triage labels. Return the triage labels it now carries, the comment's address (empty without a comment) and whether you closed it.

## What to read

- `labelMapping` (a start parameter, through `read_data`): Canonical role name to the tracker's label string; empty when it was not provided.
- the variable `itemNumber` (through `read_data`): The issue's or pull request's number.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a pull request.
- the variable `category` (through `read_data`): The item's category role: the one it carries, else the one that fits, until the maintainer directs one.
- the file `comment.md` (`Read` it): The comment to post on the item, starting with the disclaimer. It may be absent: then go on without it.

## What to produce

- Return the variable `appliedLabels` through `submit_outputs`: The triage labels the item carries once applied. A JSON list of strings.
- Return the variable `commentUrl` through `submit_outputs`: The posted comment's address, empty when there was none. Plain text.
- Return the variable `closed` through `submit_outputs`: Whether the item was closed. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `readyForAgent`: The triager's record of the ready-for-agent item passed the check. It needs `appliedLabels`, `closed`. The run checks: `size(outputs.appliedLabels) == 2 && outputs.closed == false && (files["comment.md"] == "" || (has(outputs.commentUrl) && outputs.commentUrl != ""))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, holding issues, pull requests, labels and comments. is reached with the `gh` command (Bash). When it cannot be reached, write nothing and return no event.
