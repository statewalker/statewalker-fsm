Commit the handoff note `handoff.md` in the session's root pull request, then link it.

1. In the checkout `rootCheckout`, on the branch it is on, copy the note into the `handoffs/` folder of its subject, where `docs/process/handoffs.md` says notes go (without that file: `docs/follow-up/handoffs/`), as `<date>-<short-title>.md`. Commit that one file and push the branch. Use `git -C <rootCheckout>` for every git command.
2. Comment one line on the root ticket `rootRef` linking the note (`gh issue comment <n> -R <owner/repo> --body …`).

Return `noteLink`, the note's address or its path in the repository, and `event`: `noteLinked`. When you were sent back, commit and comment nothing twice: read what is there.
