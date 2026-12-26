# The standard procedure

claim, fix (tests first), gate, merge, release, hand off.

- **Landing order.** Lower layers of `docs/projects.md` land and release first.
- **Branches.** One branch per repository and session. A pull request is squashed on merge.
- **Release.** Each repository releases through its `version packages` pull request; its `PUBLISHING.md` has the details. The session merges it after the gate, waits for `publish`, and checks `npm view`.
- Repositories are registered by cloning them next to each other; nothing else is needed.

See `merging.md` (the gate), `prevention.md` (tests first), `handoffs.md` (notes) and `../agents/issue-tracker.md` (claims).
