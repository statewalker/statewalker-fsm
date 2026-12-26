Publishing the approved `tickets` broke off, or left no usable record. Find out which of them are out. Only read: create, change, close and delete nothing. Read the variables with `read_data`.

- `tracker.kind` is `local`: look at the files in `<repository>/.scratch/<featureSlug>/issues/`. Ticket number 1 is the file starting `01-`, and so on.
- Otherwise: look in the project `tracker.project` of that tracker for issues with each ticket's title and its text, with the operations of the tracker doc (`tracker.doc`, a path in the folder `repository`), naming the project in every command. `publication`, when given, is what the publishing step last recorded: check it, do not trust it.

A ticket is published when its file or issue is complete: what to build, acceptance criteria, its blocking edges (native links, or the text "Blocked by"), and its `ready-for-agent` status (a file) or label (an issue: `labelInstruction` when given, an empty one meaning none, else the value of `ready-for-agent` in `triageLabels`), and on a tracker, when `sourceIssue` is not empty, its sub-issue link.

Return:
- the variable `found`: one entry per ticket of `tickets`:
  `{ "number", "title", "published", "location", "edges", "label", "subIssue" }`: `location` is the file's path from the repository's root or the issue's identifier (given for an incomplete one too, empty when there is none); `edges` is `"native"` or `"text"`, the way edges are set there, empty when there is no file or issue; `label` is the status or label found, empty for none; `subIssue` says whether it is a sub-issue of the source issue (false for files);
- the variable `stock`: `allFound` when every ticket is published, else `someMissing`.

When the tracker or the repository cannot be read, return no variable: do not guess.
