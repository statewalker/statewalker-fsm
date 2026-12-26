Reproduce the fix through the shipped dependencies.

Read `review-request.md`, and with `read_data`: `findings`, `reproduceAsk`, `pullRequest`, `headSha`. Work in your own scratch clone, never a lane's checkout. For each entry of `reproduceAsk`, exercise the fix through the real transport and the shipped dependencies, not by calling the handler directly. Use port 0, and stop only processes you started yourself, never by name.

Outputs:
- `reproduction` = for each fix asked about: whether it was reproduced, and what you saw (commands and results). If it cannot be done, say so and why.
- `event` = `reproductionReported`

## How the previous visit ended
If you were sent back, change only what the reason names.

Done when each fix asked about has its reproduction result.
