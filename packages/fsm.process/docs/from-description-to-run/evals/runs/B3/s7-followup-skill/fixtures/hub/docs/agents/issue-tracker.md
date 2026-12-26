# Issue tracker

Issues live in each repository's GitHub issues; use `gh`.

## Claims

A claim is a comment `Claim: <branch>` on the issue. It is live until the issue closes or a comment `Release: <branch>` follows it. Never work on an issue under another branch's live claim.

## Labels

- `bug`, `feature`: the kind.
- `deferred`: a known bug put off on purpose.
- `ready-for-human`: the ticket waits on a person.
- `wayfinder`: a Wayfinder ticket. It takes no triage label (`ready-for-human` included).

## Checkpoints

A comment on the root ticket that starts with `Progress:`, holding the table of issues, pull requests and releases, and a `Waiting on human:` line for each thing a person must do.
