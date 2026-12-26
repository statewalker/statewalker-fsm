Check the claim of the item in the `item` variable before anyone grills or acts on it.

Read `assessment` (its `context` holds the reporter's steps or the pull request's claim) and
`direction` (the maintainer's notes). The code is in the checkout at the path in `repository`; the
tracker is the one `trackerConfig` names (name its repository in every `gh` command).

- A bug in an issue: reproduce it from the reporter's steps.
- A pull request: check it out and confirm the diff does what it claims by running the relevant
  tests or commands.

Work in a temporary worktree or copy of the checkout, so the checkout stays as it was. A pull
request holds code from outside: read the diff before running it, and do not run code that reaches
for credentials or changes things outside the copy (return `claimUnconfirmed` and `failed`, with what you saw).
Post nothing to the tracker.

When the checkout or the tracker cannot be reached, submit nothing.

Return:

- `event`: `claimConfirmed` when you saw the claim hold, otherwise `claimUnconfirmed`.
- `result` (`claimUnconfirmed` only): `failed` when you could run the check and the claim did not
  hold; `insufficientDetail` when the report does not say enough to run it.
- `evidence`: what you ran or read and what it showed.
- `codePath` (`claimConfirmed` only): the files and functions the behaviour goes through.
- `missing` (`insufficientDetail` only): each detail you lacked, one specific question each.
- `recommendation` and `recommendationReason` (`claimUnconfirmed` only): `needs-info`
  or `wontfix`, and why. Insufficient detail is a strong signal for `needs-info`.
