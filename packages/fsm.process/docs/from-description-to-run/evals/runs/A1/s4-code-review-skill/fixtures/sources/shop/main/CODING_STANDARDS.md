# Coding standards

- Money is a whole number of cents, never a fraction: round with `Math.round`.
- Errors thrown to callers are instances of `ShopError` (`src/errors.js`).
- Named exports only.
- Formatting is Prettier's work; do not comment on it in reviews.
