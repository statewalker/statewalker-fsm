Publish the approved `tickets` to the issue tracker (`tracker`) at `trackerLocation`. Read its README.md first: it states how to read and create issues, how to set a native blocking relationship and a sub-issue, and how labels are stored.

- One issue per ticket, in dependency order (blockers first), so each issue's blockers already have real ids when you create it.
- Title: the ticket's title. Body, in Markdown, with these sections: `## Parent` (a reference to the parent issue, only when `parentIssue` is given), `## What to build` (the ticket's `delivers`), `## Acceptance criteria` (one `- [ ]` line per criterion). Add `## Blocked by` only when the tracker has no native blocking relationship; this tracker has one, so set it natively with the real ids instead.
- When `parentIssue` is given, make every new issue its sub-issue.
- Apply the label `readyLabel` (`ready-for-agent` when it is not given).
- Do NOT close or modify any existing issue, the parent included.
- No specific file paths or code snippets in the bodies.

Return `issueIds`: a JSON object mapping each ticket number (as a string) to the id of the issue you created for it.

When the tracker cannot be reached or read, create nothing and return nothing: the run stops there.
