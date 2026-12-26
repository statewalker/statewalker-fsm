Read `direction` with `read_data` and tell which outcome it gives. Change nothing and write nothing.

Return the variable `event`, one of:

- `readyForAgent`: the directed state is `ready-for-agent`.
- `readyForHuman`: the directed state is `ready-for-human`.
- `needsInfo`: the directed state is `needs-info`.
- `needsTriage`: the directed state is `needs-triage`.
- `alreadyImplemented`: the directed state is `wontfix` and the reason is `alreadyImplemented`, whatever the category.
- `rejectedBug`: the directed state is `wontfix`, the reason is `rejected` and the category is `bug`, for an issue or a PR.
- `rejectedEnhancement`: the directed state is `wontfix`, the reason is `rejected` and the category is `enhancement`, for an issue or a PR.
