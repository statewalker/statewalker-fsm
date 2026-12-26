Write `triage-notes.md`, starting with the `disclaimer` line:

```markdown
## Triage Notes

**What we've established so far:**

- …

**What we still need from you (@reporter):**

- …
```

Put the reporter's handle in place of @reporter. Under "established" list every resolved point of
`grilling.json` word for word, and what `issue.json`, `notes.json`, `context.json` and
`verification.json` settle. Ask at least one specific, actionable question not already resolved.

With `trackerCli`, give the item in `target` the `category` label and `needs-info`, removing any other
category or state label (strings from `labelMapping`), and post the notes as a comment.

Return `appliedRoles`: `{ "category": …, "state": "needs-info" }`, `questions` (as written in the
notes), and `event`: `needsInfo`.

Done when the item carries one category role and `needs-info`, with the notes posted.

## How the previous visit ended

When it was sent back, change only what the reason names.
