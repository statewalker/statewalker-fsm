Commit `handoff.md` at `notePath` in the repository checked out at `projectRoot`, in the session's root pull request: the pull request open from `sessionBranch` in that repository. When there is none yet, open it. Commit nothing else.

When this step is asked again, the note may already be committed: look at the pull request first and commit nothing twice.

Return the variable `noteUrl`: the note's URL on the host. When the push is refused, return nothing.
