Read "Checkpoints" in `docs/agents/issue-tracker.md` and "When to write a note" in `docs/process/handoffs.md`, both in the
`workspace` folder.

Post `progress.md` word for word as a comment on `rootTicket` (`gh issue comment <n> -R <owner/repo> --body-file progress.md`).
When that comment is already there, do not post it again.

Then judge, by "When to write a note", whether the issues and pull requests can hold everything the next session needs to
continue. Return `event` `noNote` with `checkpoint.left` empty when they can; else `noteNeeded` with `checkpoint.left` saying in a few
sentences what they cannot hold, linking the issues and pull requests instead of repeating them. The note's table and lists
are written for you afterwards. Return also `checkpoint.progressUrl`.
