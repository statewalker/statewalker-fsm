# The issue tracker (fake)

All tracker and code-host operations go through the `forge` command (`forge help`).

## Claims
- A claim is `forge issue claim <ref> --by <session>`. A claim is live when `claim.live` is true in `forge issue view <ref>`. Never work an issue with a live claim held by someone else.
- A duplicate shows `duplicateOf` in `forge issue view`.

## Checkpoints
- A checkpoint on the root ticket is a comment starting `Progress:` followed by a table `| issue | pull request | release |`, then one line `Waiting on human: <what> — <exact steps>` per waiting item.
- A ticket with something waiting on a human gets the label `ready-for-human` (`forge issue label <ref> ready-for-human`), except a Wayfinder ticket (`type: wayfinder` in `forge issue view`), which takes no triage label: comment `Waiting on human: …` on it instead.
