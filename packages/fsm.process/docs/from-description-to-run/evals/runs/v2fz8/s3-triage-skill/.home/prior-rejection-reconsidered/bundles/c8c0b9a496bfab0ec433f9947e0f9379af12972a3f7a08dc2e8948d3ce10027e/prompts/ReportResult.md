Read `verification`, `direction` and `maintainerNote` with `read_data`.

Write `verificationMessage` for the maintainer: the result first, then what was done and seen, with the code path when confirmed and the missing details when insufficient. For insufficient detail, recommend `needs-info`. End by saying whether the earlier direction still stands or the maintainer must choose. Post nothing on the item.

Return the variable `event`, one of:

- `stands`: the result is `confirmed` and nothing found speaks against the earlier direction; or the direction is `wontfix` as already implemented and the result shows only that the behaviour already exists.
- `choiceDue`: in every other case: the result is `refuted` or `insufficient`, or it is `confirmed` but something found speaks against the earlier direction.
