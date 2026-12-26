Find the item the maintainer named. Change nothing.

Read with `read_data`: `request`, `setup`, `issueTracker`, `trackerConfig`. With the command-line
tool named by the tracker config, resolve `request.item` to an issue or a PR as the config says (a
bare `#42` may be either). A named PR is taken up regardless of its author and of
`setup.prsInScope`.

When the number names no issue or PR, return `event`: `notFound` and no `item`.

Otherwise return `item`:

- `ref`: the item, for example `#42`.
- `kind`: `issue` or `pr`.
- `categoryRoles` and `stateRoles`: every category and state role it carries, as canonical names
  (translate the labels through `setup.mapping`); empty lists when none.
- `reporterReplied`: true when the reporter was active after the last triage notes (the comment
  with a `## Triage Notes` heading under the AI disclaimer); false when there are no notes.
- `requestedRole` and `requestedReason`: only when `request.action` is `override`, copied from
  `request.role` and `request.reason`.

Return `event`: `resolved`.

On a send-back, change only what `## How the previous visit ended` names.

Done when item holds the issue or PR with its roles, or the number is found naming nothing.
