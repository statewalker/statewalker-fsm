Read the tracker config at `trackerConfig`: it says which commands to use, whether PRs are a request surface and who counts as external. Name the tracker in every command (for a `gh`-like tool, `-R <tracker>`). `labelMapping` gives the tracker's label for each role.

Find the open items of three buckets:

1. `unlabeled`: never triaged; it carries no state role.
2. `needs-triage`: evaluation in progress.
3. `needs-info`: it carries needs-info **and** its reporter commented after the last triage notes (the last comment headed "Triage Notes"). A needs-info item without such a comment is left out.

PRs: only when the config puts them in scope, and then only external ones; a collaborator's in-flight PR is not triage work.

Return `prsInScope` (true or false) and `waiting`, one entry per item: `{ "ref": "#42", "kind": "issue" | "PR", "bucket": "unlabeled" | "needs-triage" | "needs-info", "since": "<date the item was opened, YYYY-MM-DD>", "external": true | false, "summary": "<one line>" }`. `external` says whether the author is external. The list is sorted and counted for you.

Return `event`: `attentionListed`, or `listed` with an empty `waiting` when nothing waits. Change nothing on the tracker. When the tracker cannot be reached, return nothing and stop.
