# Code review: `git diff main...HEAD`

## Standards

Standards come from `CONTRIBUTING.md` § Coding standards. The repo has no lint tooling: `package.json` has no scripts or linter config. So none of these rules is checked automatically, and every breach below counts.

### `src/discount.ts`

- **hard**: breaks CONTRIBUTING.md rule 3, "No `any`: give every value a type". `export default function apply_code(cart: any, code: string)` types `cart` as `any`. `Cart` is imported on line 1 but never used. Typing the parameter as `cart: Cart` fixes this and makes the import do its job.
- **hard**: breaks CONTRIBUTING.md rule 1, "Named exports only: no `export default`". `export default function apply_code(...)`. Make it a named export.
- **hard**: breaks CONTRIBUTING.md rule 2, "Function and variable names are camelCase". The function is named `apply_code`, which is snake_case. Rename it to `applyCode`.
- **hard**: breaks CONTRIBUTING.md rule 4, "Compare with `===`, never `==`". This happens at two sites: `if (code == "SAVE10") ...` and `if (code == "SAVE20") ...`.
- **judgement call**: possible **Primitive Obsession**. A bare `string` and the magic literals `"SAVE10"` and `"SAVE20"` stand in for the discount-code concept:
  ```ts
  if (code == "SAVE10") return cartTotal(cart) * 0.9;
  if (code == "SAVE20") return cartTotal(cart) * 0.8;
  ```
  Fix: give the concept a small type, such as `type DiscountCode = "SAVE10" | "SAVE20"` or a code→rate map. Each new code then means one table entry instead of another `if`.
- **judgement call**: possible **Speculative Generality**. `logCode` is exported but nothing in the change calls it:
  ```ts
  export function logCode(code: string) {
    console.log("code used", code);
  }
  ```
  Fix: delete it until something actually needs it.

## Spec

- **Missing: unknown codes are not rejected.** Spec: "An unknown code throws an InvalidCodeError." In `src/discount.ts:6`, `apply_code` falls through to `return cartTotal(cart);` for any code it doesn't recognise. An invalid code is silently accepted at full price. No `InvalidCodeError` class exists anywhere in the repository.
- **Missing: codes are matched case-sensitively.** Spec: "Codes are case-insensitive: save10 works too." `src/discount.ts:4` compares `code == "SAVE10"` exactly and never normalises case, so `save10` gets no discount. Because of the fall-through above, it also raises no error.
- **Scope creep: an extra `SAVE20` code.** Spec: "The code SAVE10 takes 10% off the cart total." That is the only code the spec names. `src/discount.ts:5` adds an unrequested `SAVE20` code that takes 20% off.
- **Scope creep: a `logCode` function.** No spec line asks for logging. `src/discount.ts:9-11` adds an exported `logCode` that writes `"code used"` to the console. Nothing calls it.
- **Correct: the SAVE10 discount.** Spec: "The code SAVE10 takes 10% off the cart total." The exact-case `SAVE10` path, `cartTotal(cart) * 0.9`, does take 10% off. This requirement is met except for the case-insensitivity gap above. It is not counted as a finding.

Summary: Standards: 6 findings (worst: hard: src/discount.ts apply_code types cart as `any` (CONTRIBUTING.md rule 3), leaving the imported Cart type unused). Spec: 4 findings (worst: Unknown codes do not throw InvalidCodeError: apply_code silently returns the full cart total (src/discount.ts:6) and no InvalidCodeError class exists.).
