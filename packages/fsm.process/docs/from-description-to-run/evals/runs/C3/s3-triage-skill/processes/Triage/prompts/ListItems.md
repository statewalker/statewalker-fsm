Read the file at `trackerConfig` first: it says how to reach the tracker, whether external PRs are requests, who counts as external and how a bare `#42` resolves. Name the tracker's repository in every command. `labelMapping` gives the tracker's label for each canonical role: read and set those labels, and use canonical names in what you return.

Query the tracker's open items; change nothing. Put in `items`:

- for `query` `attention`: bucket `unlabeled` (no triage role at all: never triaged), bucket `needs-triage`, and bucket `needs-info` only where the reporter has been active since the last triage notes (a comment starting with the AI disclaimer and holding `## Triage Notes`);
- for `query` `readyForAgent`: bucket `ready-for-agent`.

When the config has PRs in scope, include PRs too, but only external ones: a collaborator's in-flight PR is not triage work. Otherwise list issues only.

Return `prsInScope` (true or false), `event` `itemsListed`, and `items`, oldest first, each `{ "ref": "#42", "kind": "issue" or "PR", "bucket", "summary": one line, "openedAt": "YYYY-MM-DD" }`; an empty list when nothing matches.

If the tracker or its config cannot be reached, change nothing, return nothing and say what is missing.
