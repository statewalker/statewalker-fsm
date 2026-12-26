# Issue tracker

GitHub issues, through `gh`, always with `-R <owner/repo>`.

- **Claim:** a comment `Claim: <branch>` and the label `claimed`. A claim is live while the issue is open and carries the label. Closing the issue ends it.
- **Labels:** `bug`, `feature`, `deferred-bug`, `ready-for-agent`, `ready-for-human`, `claimed`.
- **Wayfinder tickets** carry the label `wayfinder`; they take no triage label.

## Checkpoints

A checkpoint is one comment on the root ticket. It starts with `Progress:` and holds the table issue, pull request, release. Below it, one line `Waiting on human: …` for each thing only the human can do.
