# What was made

Nothing here was mended by hand; only the repository's formatter went over it (so the line counts are a little higher than as made).

- `<workflow>/model.json`, `automation.json`, `RESULT.md`, `MAPPING.md`: from the Formalizer. `refunds` also has the compiled `processes/`, which the Durable Object test runs. Compile the others with `formalize3/compiler/compile.ts <model.json> <folder>`.
- `<workflow>/script.mjs`, `script-2.mjs`: the scripts an AI wrote, first and second making.
- `refunds-changed/script-1.mjs` to `script-3.mjs`: `refunds/script.mjs`, changed by an AI to the new rule, three times. The Formalizer's `refunds-changed` library is not kept here; its rows are in `../results`.
