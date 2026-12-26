Read `item` and `direction` with `read_data` and tell which check fits. Check nothing yourself.

Return the variable `event`, one of:

- `pullRequest`: `item.kind` is `PR`, whatever the category. This comes before the two below.
- `bug`: the item is an issue and `direction.category` is `bug`.
- `enhancement`: the item is an issue and `direction.category` is `enhancement`.
