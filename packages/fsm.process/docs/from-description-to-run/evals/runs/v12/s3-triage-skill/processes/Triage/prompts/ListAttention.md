Show the maintainer what needs attention. Change nothing.

Read with `read_data`: `setup`, `issueTracker`, `trackerConfig`. Query the tracker with the
command-line tool named by the tracker config, using the label strings of `setup.mapping`.

Write `listing` with three buckets in this order, each headed by its name and count, items oldest
first:

1. `Unlabeled`: never triaged.
2. `needs-triage`: evaluation in progress.
3. `needs-info` with reporter activity since the last triage notes (the comment with a
   `## Triage Notes` heading under the AI disclaimer).

Each item is one line starting with `- `: its number and a one-line summary. Start no other line
with `- `. When `setup.prsInScope` is true, include PRs, external ones only as the tracker config
defines external, and tag each item line `[PR]` or `[issue]`. An empty bucket keeps its heading
with a count of 0.

Return `attentionCount`, the number of item lines, and `event`: `attentionListed` when it is above
0, `listed` when the three buckets are empty.

On a send-back, change only what `## How the previous visit ended` names.

Done when listing holds the three buckets, oldest first, with counts and a one-line summary per
item.
