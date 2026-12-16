# Code review: `git diff main...HEAD`

## Standards

No linter or formatter is configured (`package.json` has no scripts or dev dependencies), so every rule in `CONTRIBUTING.md` is checked here by hand.

- **hard**: `src/discount.ts:3` breaks CONTRIBUTING.md rule 1, "Named exports only: no `export default`": `export default function apply_code(...)`. Make it a named export.
- **hard**: `src/discount.ts:3` breaks CONTRIBUTING.md rule 2, "Function and variable names are camelCase": `apply_code` is snake_case. Rename it to `applyCode`.
- **hard**: `src/discount.ts:3` breaks CONTRIBUTING.md rule 3, "No `any`: give every value a type": `cart: any`. `Cart` is already imported but never used, so type the parameter as `cart: Cart`. Giving the function a `: number` return type would also make everything explicit.
- **hard**: `src/discount.ts:4-5` breaks CONTRIBUTING.md rule 4, "Compare with `===`, never `==`": `if (code == "SAVE10")` and `if (code == "SAVE20")`. Use `===`.
- **judgement call**: possible **Primitive Obsession**. The discount code is a bare `string`, and its meaning is spread across hard-coded strings and multipliers:
  ```ts
  if (code == "SAVE10") return cartTotal(cart) * 0.9;
  if (code == "SAVE20") return cartTotal(cart) * 0.8;
  ```
  Give the concept a small type, such as a `DiscountCode` union or a `Record<DiscountCode, number>` rate map. Then a new code means one new map entry instead of another `if`, and the repeated `cartTotal(cart) * …` shape goes away.
- **judgement call**: possible **Speculative Generality**. `logCode` is exported, but nothing in the change calls it. It is also a thin wrapper around `console.log`:
  ```ts
  export function logCode(code: string) {
    console.log("code used", code);
  }
  ```
  Remove it until a real caller needs it.

## Spec

Reviewed `git diff main...HEAD` (commit 2bd1505 "Add discount codes"), which adds `src/discount.ts`, against issue #12.

**Missing or partial**

- **Unknown codes do not throw (missing).** Spec: "An unknown code throws an InvalidCodeError." `apply_code` ends in `return cartTotal(cart);`. An unknown code returns the full total and no error is raised. `InvalidCodeError` is not defined anywhere in the repository.
- **Codes are not case-insensitive (missing).** Spec: "Codes are case-insensitive: save10 works too." The check is `code == "SAVE10"`, an exact match, so `save10` gets no discount. Combined with the bullet above, a lowercase code is silently treated as "no discount" instead of being applied.

**Scope creep**

- **Extra `SAVE20` code.** Spec: "The code SAVE10 takes 10% off the cart total." That is the only code the spec defines. The diff also adds `SAVE20` (20% off), which nobody asked for.
- **`logCode` function.** No spec line asks for logging. The diff adds an exported `logCode` that writes `"code used", code` to the console. Nothing calls it.

**Implemented but wrong**

- None. Spec: "The code SAVE10 takes 10% off the cart total." `cartTotal(cart) * 0.9` gives the right amount for the exact string `SAVE10`. The other problems with this check are covered above.

Summary: Standards: 6 findings (worst: hard: src/discount.ts types cart as `any` (CONTRIBUTING.md rule 3), which turns off type checking on the cart input). Spec: 4 findings (worst: Unknown codes do not throw InvalidCodeError: apply_code returns the full cart total instead, so bad codes fail silently).
