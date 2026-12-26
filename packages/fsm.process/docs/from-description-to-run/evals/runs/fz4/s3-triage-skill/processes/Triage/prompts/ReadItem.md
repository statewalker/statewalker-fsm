Read the variables with `read_data`. Read the file `trackerConfig` names: it says which tracker and command-line tool to use and how. Use only that tool, always for the tracker of `repository`, never one it finds by itself. `labelMapping` gives the tracker's label string for each canonical role; report roles by their canonical names, never by the label strings. If the config, the tracker or the item cannot be reached, invent nothing: write no output and stop.

Resolve `itemNumber` to an issue or a PR as the config says, and read it in full. An item named by the maintainer is read whoever its author is.

Write `item.md` with these sections, quoting the item in full rather than summing it up: `## Body` (the title first), `## Comments` (every comment, with author and date), `## Labels` (as the tracker has them), `## Author`, `## Dates` (created, updated) and, for a PR, `## Diff`. An empty section says so.

Change nothing on the tracker.

Return `itemType` (`issue` or `pr`), `itemTitle`, `stateRoles` and `categoryRoles` (every canonical role its labels map to, conflicting ones included; empty when none), `hasPriorNotes` (a comment holds triage notes, headed "Triage Notes"), `reporterReplied` (the item's author commented after the last triage notes; false without notes), and `event`: `read`.

If `## How the previous visit ended` gives a reason, change only what it names and keep the rest; read a file before you rewrite it.

Done when `item.md` holds the whole item and the variables describe it.
