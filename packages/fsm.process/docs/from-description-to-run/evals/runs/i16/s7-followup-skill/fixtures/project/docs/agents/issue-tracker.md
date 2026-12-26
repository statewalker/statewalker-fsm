# The issue tracker

## Claims

A session claims an issue with a comment `Claimed by session <session branch>`. The claim is live until a later comment `Released claim` by the same session. An issue with a live claim of another session is not taken.

## Duplicates

An issue labelled `duplicate`, or whose body says `Duplicate of owner/repo#n`, is a duplicate.

## Checkpoints

A checkpoint is a comment on the root ticket starting with `Progress:`, followed by the table of issue → pull request → release, then one line per open item for a person: `Waiting on human: <what> — <the exact steps>`.

## Labels

A root ticket with Waiting on human items is labelled `ready-for-human`. A Wayfinder ticket (labelled `wayfinder`) takes no triage label: comment `Waiting on human: …` on it instead.
