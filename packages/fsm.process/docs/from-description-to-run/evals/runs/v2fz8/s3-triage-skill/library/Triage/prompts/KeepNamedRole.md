Read `item`, `namedRole`, `stateRoles`, `labelMapping` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Keep the label of `namedRole` and remove the labels of the other `stateRoles`. Touch no other label and post nothing. Do not retry a refused change.

Return `labelChange`.

Return the variable `event`, one of:

- `failed`: the tracker refused a label change. Return `failure` too: what failed and what was already done.
- `kept`: the other state labels are removed and the named one is left.
