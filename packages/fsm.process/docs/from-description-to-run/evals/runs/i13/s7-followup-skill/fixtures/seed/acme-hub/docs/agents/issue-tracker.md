# The issue tracker

## Claims

Claim an issue before working on it: add the label `in-progress` and comment
`Claim: <session branch>`. A claim is **live** when the issue carries `in-progress` and its latest
`Claim:` comment is less than 24 hours old. Never work on an issue with someone else's live claim.
Closing the issue releases the claim.

## Checkpoints

A coordinator checkpoints a root ticket with one comment:

```
Progress:
| Issue | Pull request | Status | Release |
| ... |
Waiting on human: <what the human must do>
```

one `Waiting on human:` line per item. An item waiting on a human is commented on its own issue
or pull request too, starting `Waiting on human:` and giving the exact steps.

## Labels

`ready-for-human` marks a ticket with Waiting on human items. A Wayfinder ticket (label
`wayfinder`) takes no triage label: comment `Waiting on human: …` on it instead.
