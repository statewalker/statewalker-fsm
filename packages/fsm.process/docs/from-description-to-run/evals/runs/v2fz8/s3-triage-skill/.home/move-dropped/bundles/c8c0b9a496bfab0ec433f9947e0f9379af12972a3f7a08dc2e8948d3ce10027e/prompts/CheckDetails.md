Read `direction`, `maintainerNote`, `itemContent`, `redundancy`, `priorRejections` and `codebaseFindings` with `read_data`.

The maintainer's direction comes first: never change what it names. Fill in only what it leaves out, and only when the maintainer's words, the item or the findings make it clear; do not guess.

Return `settledCategory`, `settledReason` and `missingDetails`.

Return the variable `event`, one of:

- `unclear`: the direction, the item and the findings together do not settle one category; or the state is `wontfix` and they do not settle whether the request is already implemented or rejected.
- `complete`: in every other case. An item with no category label or both is no obstacle when the direction names one.
