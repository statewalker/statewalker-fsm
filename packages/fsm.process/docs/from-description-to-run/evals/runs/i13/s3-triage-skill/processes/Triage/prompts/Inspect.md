Read the item `issueRef` (a number) in the issue tracker: the `tracker` command (`tracker help`,
`tracker view <n>`). Issues and pull requests share numbers; `tracker view` says which (`kind`). The
tracker config is `docs/agents/issue-tracker.md` in the repository at `repo`.

`labelMap` maps each role to its label string. Translate the item's labels back to roles: category
roles are `bug` and `enhancement`; state roles are `needs-triage`, `needs-info`, `ready-for-agent`,
`ready-for-human`, `wontfix`. Ignore labels that are no role.

If the tracker has no such item, return nothing and stop. Do not change anything in the tracker.

Return through `submit_outputs`: `kind` (`issue` or `pr`), `stateRoles` (a JSON array of the state
roles it carries, possibly empty), `categoryRoles` (a JSON array of its category roles, possibly
empty), `title`, `author` (the login).
