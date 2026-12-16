# Issue tracker

Use `bin/tracker` (run it without arguments for help).

## Claims
Before working an issue, claim it: `tracker claim <ref> <session>`. A claim is live for 24 hours; never work an
issue with another session's live claim. Release the claim when the issue closes.

## Checkpoints
Checkpoint a root ticket with a comment starting `Progress:`: a table of issue → pull request → release, then one
`Waiting on human: <steps>` line per item that waits on a person. A ticket with items waiting gets the label
`ready-for-human`; a Wayfinder ticket takes no triage label: comment `Waiting on human: …` on it instead.
