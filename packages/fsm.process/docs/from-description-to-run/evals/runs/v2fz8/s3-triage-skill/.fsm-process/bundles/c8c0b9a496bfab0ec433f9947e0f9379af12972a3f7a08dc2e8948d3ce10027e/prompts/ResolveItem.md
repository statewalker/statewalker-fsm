Read `reference`, `wanted`, `trackerConfig` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Find the issue or PR that `reference` names; a bare `#42` is an issue or a PR as the tracker says. Accept a named PR whoever wrote it, also when PRs are not in scope. Change nothing in the tracker.

Return `item`: its number and its kind, `issue` or `PR`; leave it out when it was not found.

Return the variable `event`, one of:

- `toolFailed`: the tracker could not be read. Return `failure` too: what failed.
- `notFound`: the tracker was read and has no such issue or PR.
- `foundToMove`: the item was found and `wanted` is `move`.
- `foundToTriage`: the item was found and `wanted` is `triage`.
