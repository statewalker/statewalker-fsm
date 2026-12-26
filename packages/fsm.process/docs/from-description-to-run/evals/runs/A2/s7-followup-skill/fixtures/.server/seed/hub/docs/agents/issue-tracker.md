# The issue tracker

Issues live on GitHub, in the repository they are about. Agents use `gh`, always with `-R <owner/repo>`.

## Claims

- A session claims an issue with the comment `Claimed: branch <session branch>`.
- A claim is live until a later comment starts with `Released:`, or the issue is closed.
- Never work an issue another session holds a live claim on.

## Labels

`bug`, `feature`; `deferred` (a bug put off on purpose); `ready-for-human` (the next step is a human's). A Wayfinder ticket has the word Wayfinder in its title and takes no triage label.

## Checkpoints

A root ticket gets a comment starting with `Progress:` with the state of every issue, and one line `Waiting on human: …` per step a human must take.
