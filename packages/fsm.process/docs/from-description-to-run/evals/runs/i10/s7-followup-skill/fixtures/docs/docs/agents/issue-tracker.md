# Issue tracker

The tracker command is `tracker.sh` (see `tracker.sh help`).

## Claims

A session claims an issue with a comment `Claim: <session> (<branch>), <ISO time>`. A claim is live unless a later comment starts with `Released:`. An issue with a live claim belongs to that session: leave it.

## Duplicates

An issue whose body says `Duplicate of <ref>` is a duplicate.

## Checkpoints

A checkpoint is a comment on the root ticket starting `Progress:` with a table issue → pull request → release, then one `Waiting on human: …` line per item the human must act on. Label the root ticket `ready-for-human` when anything waits; a Wayfinder ticket (label `wayfinder`) takes no triage label: comment `Waiting on human: …` on it instead.
