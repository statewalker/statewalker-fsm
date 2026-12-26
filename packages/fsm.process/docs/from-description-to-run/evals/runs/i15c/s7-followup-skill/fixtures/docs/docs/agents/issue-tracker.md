# The issue tracker (short fake)

## Claims

A session claims an issue with a comment `Claimed by <session> (lane <owner/repo>)`. A claim is live until a later comment `Released by <session>` or the issue closes. Never work an issue with someone else's live claim.

## Duplicates

A duplicate carries the `duplicate` label and a comment `Duplicate of <owner/repo#n>`.

## Kinds

Every issue has a `bug` or `feature` label. An issue another one builds on is named in that one's body: `Builds on <owner/repo#n>`.

## Checkpoints

A session checkpoints the root ticket with a comment starting `Progress:`: a table issue | pull request | release, then one line `Waiting on human: <ref>: <steps>` per item a human must do. A ticket whose list is not empty is labelled `ready-for-human`, except a Wayfinder ticket (title starting `Wayfinder` or the `wayfinder` label), which takes no triage label: comment `Waiting on human: …` on it instead.
