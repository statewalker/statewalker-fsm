Read `item`, `labelMapping` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Read the item in full: title, body, every comment, labels, author, dates, whether it is closed and, for a PR, the diff. Change nothing.

Return `itemContent` with what you read, and `stateRoles`: the canonical state roles its labels map to through `labelMapping` (category labels are not state roles).

Return the variable `event`, one of:

- `failed`: the item, or the diff of a PR, could not be read. Return `failure` too: what failed and what was already done.
- `conflicting`: the item was read and carries two or more state roles.
- `consistent`: the item was read and carries one state role or none.
