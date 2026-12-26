Read `item`, `itemContent`, `direction`, `labelMapping`, `reopen` and `tracker` with `read_data`. Work on the tracker `tracker` with its command-line tool, naming the repository in every command (`gh … -R <tracker>` on GitHub).

Give the item the labels of `direction.category` and `direction.state`, and remove every other category and state label of `labelMapping`. Leave its other labels alone. Reopen the item only when `reopen` is true. Do not close it. Do not retry a refused change.

Return `labelsSet`: exactly the two labels, as `labelMapping` writes them.

Return the variable `event`, one of:

- `failed`: the tracker refused a label change, or a reopening the maintainer asked for. Return `failure` too: what failed and what was already done.
- `closeDue`: the labels are set and the directed state is `wontfix`.
- `set`: the labels are set and the directed state is not `wontfix`.
