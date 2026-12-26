On the item itemRef in the tracker: post comment.md as a comment, unchanged, when the file exists (first look whether it is already posted, so a retry never posts twice). Then set the labels: the label roleLabels gives for the category in category and the one it gives for ready-for-agent, removing the labels of every other category and state role and leaving unrelated labels alone. Leave the item open. Read the item back and return labels (all its labels now), closed (true when it is closed) and commentUrl (the posted comment's URL, or an empty text when there was no comment).

## What to read

- `roleLabels` (a start parameter, through `read_data`): The label string the tracker uses for each canonical role name.
- `repo` (a start parameter, through `read_data`): The path of the project repository.
- `trackerConfig` (a start parameter, through `read_data`): The issue-tracker config, a path in the repository: the tracker, whether external PRs are in scope, who is external, how a bare #42 resolves.
- the variable `itemRef` (through `read_data`): The issue or PR to triage, as #<number>.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `category` (through `read_data`): The category role of the item.
- the file `comment.md` (`Read` it): The comment to post on the item, starting with the disclaimer. It may be absent: then go on without it.

## What to produce

- Return the variable `labels` through `submit_outputs`: The labels the tracker shows on the item after the change. A JSON list of strings.
- Return the variable `closed` through `submit_outputs`: Whether the tracker shows the item closed. true or false.
- Return the variable `commentUrl` through `submit_outputs`: The posted comment's URL, empty without a comment. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `readyForAgent`: The agent showed the item ready for an agent on the tracker. It needs `labels`. The run checks: `params.roleLabels["ready-for-agent"] in outputs.labels && size(["needs-triage","needs-info","ready-for-agent","ready-for-human","wontfix"].filter(r, params.roleLabels[r] in outputs.labels)) == 1 && size(["bug","enhancement"].filter(r, params.roleLabels[r] in outputs.labels)) == 1 && outputs.closed == false && (files["comment.md"] == "" || (has(outputs.commentUrl) && outputs.commentUrl != ""))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, with its issues and pull requests. is reached with the `gh` command (Bash).
