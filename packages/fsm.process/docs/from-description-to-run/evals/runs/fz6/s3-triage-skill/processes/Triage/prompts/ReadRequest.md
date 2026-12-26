Read the `request` variable: what the maintainer asks for. Read the issue-tracker config at
`trackerConfigPath` (when given) to know how a bare number such as `#42` resolves and whether
external PRs are in scope; ask the tracker named by `issueTracker` with `trackerCli`. Change nothing
on the tracker.

Return:

- `intent`: `list` (the maintainer asks what needs attention or what is in some state), `triage`
  (look at or work on one named item) or `override` (move a named item straight to a state role).
- `target` (for `triage` and `override` only): `{ "number": …, "kind": "issue" | "PR" }`.
- `targetState` (for `override` only): `needs-triage`, `needs-info`, `ready-for-agent`,
  `ready-for-human` or `wontfix`.
- `event`: `requestRead`.

Done when `intent` holds what was asked, with the item in `target` and the requested role in
`targetState` where they apply.

## How the previous visit ended

When it was sent back, change only what the reason names.
