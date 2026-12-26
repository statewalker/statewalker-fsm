Read `readyList` and `trackerConfig` with `read_data`.

Write `listMessage` for the maintainer: the count, then one line per item in the given order, `- #<number> <summary>`, tagged `[PR]` or `[issue]` when `trackerConfig.prsInScope` is true. When the list is empty, say that nothing is ready for agents. Offer no pick.

Return the variable `event`, one of:

- `listDone`: always, once the list is written.
