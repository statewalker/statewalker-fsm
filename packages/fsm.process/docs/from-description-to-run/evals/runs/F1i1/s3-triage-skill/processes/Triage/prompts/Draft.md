Draft what will be applied to the request. Change nothing: not the tracker, not the repository. The maintainer confirms your draft first.

Read the issue or PR `request.number` from the tracker (`tracker` says how), with its labels and comments, so that the draft rests on what is there now.

Return `removedLabels`: the labels the request carries now that are category or state roles (the values of `roleLabels`; a role the mapping lacks is labelled by its own name) and are not in `wantedLabels`. Leave every other label alone.

Return `comment`, chosen by `outcome.state`. Every comment starts with the `disclaimer` line, exactly as given.

- `needs-triage`: a comment only if there was partial progress worth keeping; otherwise empty.
- `needs-info`: triage notes in this form, with everything resolved so far (also in grilling) under the first list, so that no work is lost, and specific, actionable questions, never "please provide more info":

      ## Triage Notes

      **What we've established so far:**

      - point

      **What we still need from you (@reporter):**

      - question

  Use `outcome.established` and `outcome.questions`, and replace `@reporter` with the reporter's handle.
- `ready-for-agent`: when `wantsBrief` is true, an agent brief written as `agentBriefGuide` says; when it is false, empty (unless `changeNote` asks for a comment). For a PR the brief says what an agent should do next on the diff.
- `ready-for-human`: the same structure as an agent brief, plus why it cannot be delegated (judgment calls, external access, design decisions, manual testing). For a PR it is ready for a human to merge.
- `wontfix` with `outcome.wontfixReason` `implemented`: say that the change already exists and point to where it lives (`outcome.implementedAt`). No out-of-scope entry.
- `wontfix`, rejected bug: a polite explanation.
- `wontfix`, rejected enhancement (`recordRejection` is true): a polite explanation that links the out-of-scope entry by its `entryPath`.

When `recordRejection` is true, read `outOfScopeGuide` and the files in `outOfScopeDir` under `repository`. Return `entryPath` (relative to the repository, inside `outOfScopeDir`) and `entry`, the complete text the file is to hold: a new entry, or an existing entry for the same concept with this request added. Otherwise return both as empty strings.

When `changeNote` is not empty, start from the previous `comment` and `entry` and change what the note asks. The note does not change the roles: those are settled.

Return `event`: `drafted`.
