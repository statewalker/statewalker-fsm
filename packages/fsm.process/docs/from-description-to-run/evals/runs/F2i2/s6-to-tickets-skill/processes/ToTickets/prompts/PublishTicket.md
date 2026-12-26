Create one issue on the tracker for the ticket in `current`, as the tracker's document, `setup.tracker`, says.

- Title: `current.title`. Body: the text of `issue.md`, as it is.
- Label: `triageLabel`.
- When `sourceIssue` is not empty, make the new issue its sub-issue.
- When `nativeBlocking` is true, set each issue of `blockers` as blocking the new one with the tracker's own blocking relationship; when it is false, `issue.md` already lists them.
- Never close, edit, label or comment on the parent issue, or on any issue but the new one.

First look whether the tracker already holds this ticket's issue (same title, and same parent when there is one, not among `published`), and always look when you were sent back here: then do not create another, only repair what is missing on it.

Then read the issue back from the tracker and return `event` `issueCreated` and `issue`, as the tracker shows it, not as you asked for it:
- `number`: `current.number`
- `id`: the identifier the tracker gave, as it writes it
- `parent`: its parent's identifier, or an empty string
- `label`: its triage label
- `blockedBy`: the identifiers of the issues that block it (native, or listed in its body), an empty list when none

When the tracker refuses the issue, do not work around it (no other title, no missing blocker): return `event` `refused` and `refusal`, the tracker's reason in one sentence. When the tracker cannot be reached at all, return nothing.
