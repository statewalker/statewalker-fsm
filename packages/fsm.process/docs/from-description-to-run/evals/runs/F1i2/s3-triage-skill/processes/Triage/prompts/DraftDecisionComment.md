Write to `draft.md` the body of the comment that `commentKind` calls for. Post nothing: a later step
posts it, adding the AI disclaimer as its first line and, for a rejected enhancement, the link to its
`.out-of-scope/` record. Write neither of those yourself.

By `commentKind`:

- `ready-for-agent`: an agent brief, written as the guide at `guides.agentBrief` says. Use what was
  verified (`decision.verification`) and established (`decision.established`). For a PR, the brief
  says what an agent should do next on the diff.
- `ready-for-human`: the same structure as an agent brief, plus a section headed
  `## Why this cannot be delegated` (judgment calls, external access, design decisions, manual
  testing; see `decision.reason`). For a PR, say it is ready for a human to merge.
- `needs-info`: triage notes in this shape, naming the reporter from `assessment.item`:

  ```markdown
  ## Triage Notes

  **What we've established so far:**

  - point 1

  **What we still need from you (@reporter):**

  - question 1
  ```

  Put everything resolved in this and earlier sessions under "established so far". Ask specific,
  actionable questions (`decision.openQuestions`; after a failed or insufficient verification, say
  what was tried). Never ask "please provide more info", never re-ask a resolved question.
- `needs-triage`: a short note on the partial progress. When there is none, write no file and return
  `event`: `commentSkipped`.
- `implemented`: say the behaviour already exists and point to where it lives
  (`assessment.redundancy.location`; search `repoDir` when it is missing). Return that path in
  `livesAt`, spelled as in the comment. Write nothing to `.out-of-scope/`.
- `rejected-bug`: a polite explanation of why it will not be actioned (`decision.reason`).
- `rejected-enhancement`: a polite explanation of why it will not be actioned (`decision.reason`).

Return `event`: `commentDrafted` once `draft.md` holds the comment body.
