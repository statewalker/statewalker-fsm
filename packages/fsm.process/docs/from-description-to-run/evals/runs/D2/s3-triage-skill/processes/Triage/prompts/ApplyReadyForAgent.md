When comment.md is there, post it to the item itemRef unchanged. Use the label strings of labels: set the label of category and of `ready-for-agent`, and remove every other category and state label. Then read the item again and return what it now shows: appliedState and appliedCategory, the canonical role names of its state and category labels (all of them, comma-separated, if there are several), closed, and commentUrl, the posted comment's URL (leave it out when none was posted).

## What to read

- `repo` (a start parameter, through `read_data`): The folder of the project's repository, holding the issue-tracker config, the glossary, the ADRs and .out-of-scope/.
- the variable `itemRef` (through `read_data`): The issue or PR, such as #42.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `category` (through `read_data`): The item's category role.
- the variable `labels` (through `read_data`): Each canonical role name with its label string in the tracker.
- the file `comment.md` (`Read` it): The comment to post on the item, starting with the AI disclaimer. It may be absent: then go on without it.

## What to produce

- Return the variable `appliedState` through `submit_outputs`: The canonical name of the state role the tracker shows after the change (several: comma-separated). Plain text.
- Return the variable `appliedCategory` through `submit_outputs`: The canonical name of the category role the tracker shows after the change (several: comma-separated). Plain text.
- Return the variable `commentUrl` through `submit_outputs`: The URL of the comment posted on the item. Plain text.
- Return the variable `closed` through `submit_outputs`: Whether the tracker shows the item closed after the change. true or false.
- Return the variable `event` through `submit_outputs`, one of:
  - `readyForAgent`: The tracker shows the item as ready-for-agent. It needs `appliedState`, `appliedCategory`, `closed`. The run checks: `outputs.appliedState == "ready-for-agent" && outputs.appliedCategory in ["bug", "enhancement"]`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project's issue tracker, reached with the CLI its config names (gh). is reached with the `gh` command (Bash).
