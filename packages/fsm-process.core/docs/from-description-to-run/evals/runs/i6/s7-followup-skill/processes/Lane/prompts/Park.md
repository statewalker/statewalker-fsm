The item `item` cannot be merged by the lane: the gate sent it to a human, a critical finding is still open after three passes, or the work failed (`why`, when given, says which). `handback` is its pull request only if `handback.ticket` equals `item.ref`.

Leave that pull request open (never close it) and comment on the issue (or, for the release, the version pull request) `Waiting on human: <exact steps>`: what the human must decide or do, in order, with the pull request and the last verdict's open findings. The tracker is `tracker` (`docs/agents/issue-tracker.md` under `docsDir`).

Return `parkedOf` = `cursor` exactly and `waiting: { "ref", "pr", "prOpen", "steps" }` (`prOpen`: a pull request of this item stays open; `pr`: null when none was opened).
