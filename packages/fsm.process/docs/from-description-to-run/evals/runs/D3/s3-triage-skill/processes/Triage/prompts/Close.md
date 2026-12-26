When rejection.md exists, first write its text unchanged to the path outOfScopeFile in the repository and return that path in recordPath. On the item itemRef in the tracker: post comment.md as a comment, unchanged, when the file exists (first look whether it is already posted, so a retry never posts twice). Then set the labels: the label roleLabels gives for the category in category and the one it gives for wontfix, removing the labels of every other category and state role and leaving unrelated labels alone. Then close the item. Read the item back and return labels (all its labels now), closed (true when it is closed) and commentUrl (the posted comment's URL, or an empty text when there was no comment).

## What to read

- `roleLabels` (a start parameter, through `read_data`): The label string the tracker uses for each canonical role name.
- `repo` (a start parameter, through `read_data`): The path of the project repository.
- `trackerConfig` (a start parameter, through `read_data`): The issue-tracker config, a path in the repository: the tracker, whether external PRs are in scope, who is external, how a bare #42 resolves.
- the variable `itemRef` (through `read_data`): The issue or PR to triage, as #<number>.
- the variable `itemKind` (through `read_data`): Whether the item is an issue or a PR.
- the variable `category` (through `read_data`): The category role of the item.
- the file `comment.md` (`Read` it): The comment to post on the item, starting with the disclaimer. It may be absent: then go on without it.
- the file `rejection.md` (`Read` it): The text of the .out-of-scope/ file recording the rejection. It may be absent: then go on without it.
- the variable `outOfScopeFile` (through `read_data`): The path in the repository of the .out-of-scope/ file recording the rejection. It may be absent: then go on without it.

## What to produce

- Return the variable `labels` through `submit_outputs`: The labels the tracker shows on the item after the change. A JSON list of strings.
- Return the variable `closed` through `submit_outputs`: Whether the tracker shows the item closed. true or false.
- Return the variable `commentUrl` through `submit_outputs`: The posted comment's URL, empty without a comment. Plain text.
- Return the variable `recordPath` through `submit_outputs`: The path of the .out-of-scope/ file written with the close, empty without one. Plain text.
- Return the variable `event` through `submit_outputs`, one of:
  - `closedWontfix`: The agent showed the item closed as wontfix on the tracker. It needs `labels`. The run checks: `params.roleLabels["wontfix"] in outputs.labels && size(["needs-triage","needs-info","ready-for-agent","ready-for-human","wontfix"].filter(r, params.roleLabels[r] in outputs.labels)) == 1 && size(["bug","enhancement"].filter(r, params.roleLabels[r] in outputs.labels)) == 1 && outputs.closed == true && (files["comment.md"] == "" || (has(outputs.commentUrl) && outputs.commentUrl != "")) && (files["rejection.md"] == "" || (has(outputs.recordPath) && outputs.recordPath == vars.outOfScopeFile))`.

When the run sent your last answer back ("How the previous visit ended"), fix only what it names, keeping the rest.

The project issue tracker, with its issues and pull requests. is reached with the `gh` command (Bash).
