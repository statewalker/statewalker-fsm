Read `stateRole` and `direction` with `read_data` and compare the two states. Change nothing.

Return `moveNote`: the present state, the directed one, and why the move is ordinary or unusual.

Return the variable `event`, one of:

- `ordinary`: `stateRole` is `needs-triage` and the directed state is `needs-info`, `ready-for-agent`, `ready-for-human` or `wontfix`; or the directed state is the one the item already has.
- `unusual`: in every other case: any change out of `ready-for-agent`, `ready-for-human` or `wontfix`, and any change out of `needs-info` while the reporter has not replied.
