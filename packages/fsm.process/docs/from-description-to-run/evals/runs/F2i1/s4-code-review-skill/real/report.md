## Standards

- **Discounted total not rounded to cents** (hard violation), src/discount.js, applyCode: A sum such as 999 cents gives 899.1, which total() returns and trackTotal() would send if it had no code-free call. Round the result.
  Cites: CODING_STANDARDS.md: Amounts of money are integers, in cents: round any result that may not be whole.

  ```diff
  +  return total * 0.9;
  ```
- **Default export in discount.js** (hard violation), src/discount.js, new file (and its import in src/cart.js): Use `export function applyCode` and `import { applyCode }`.
  Cites: CODING_STANDARDS.md: Use named exports only; no default exports.

  ```diff
  +export default function applyCode(total, code) {
  +import applyCode from "./discount.js";
  ```
- **applyCode lacks JSDoc** (hard violation), src/discount.js, applyCode: The exported function has no JSDoc comment.
  Cites: CODING_STANDARDS.md: Every exported function has a JSDoc comment.

  ```diff
  +export default function applyCode(total, code) {
  ```
- **No tests for src changes** (hard violation), src/cart.js and src/discount.js: The diff adds discounting and trackTotal but nothing under test/.
  Cites: CONTRIBUTING.md: Each change under `src/` comes with a test under `test/`.
- **Commit 3c91d7e names no issue** (hard violation), commit 3c91d7e (src/cart.js): "Apply discount codes to the cart total" has no issue reference; 5e07b42 has one.
  Cites: CONTRIBUTING.md: Name the issue in the commit message, as `(#12)`.
- **Unclear name x2** (judgement call, possible Mysterious Name), src/discount.js, applyCode: Possible Mysterious Name (judgement call): x2 holds the discount entry. Rename it, for example to `discount`.

  ```diff
  +  const x2 = codes[code];
  +  if (!x2) return total;
  ```
- **Discount data fields ignored by logic** (judgement call, possible Speculative Generality), src/discount.js, codes and applyCode: Possible Speculative Generality (judgement call): `percent` and `expires` are declared but never read, and 0.9 duplicates percent. Compute from `percent`; use `expires` if the spec requires expiry, otherwise delete it.

  ```diff
  +const codes = { SPRING: { percent: 10, expires: "2026-04-01" } };
  +  return total * 0.9;
  ```

## Spec

Spec: #12

- **Expired codes are not refused** (missing or partial), src/discount.js, new file (applyCode): `expires` is stored but never read, and the message appears nowhere in the diff. SPRING expired on 2026-04-01 by its own data, yet still takes 10% off.
  Cites: An expired code is refused with the message "This code has expired".

  ```diff
  const codes = { SPRING: { percent: 10, expires: "2026-04-01" } };
  ...
    const x2 = codes[code];
    if (!x2) return total;
    return total * 0.9;
  ```
- **Code's own percentage is ignored** (wrong implementation), src/discount.js, applyCode return: The factor is hardcoded and `percent` is never read. It matches only because the single code is 10%; any code with another percentage would get the wrong total.
  Cites: A code takes its own percentage off the cart total.

  ```diff
    return total * 0.9;
  ```
- **Unasked analytics call sends cart total** (scope creep), src/cart.js, new function trackTotal: The spec asks for no analytics or external transmission. This adds an export that posts the cart total to a third-party URL. It also calls total(cart) without a code, so it would report the undiscounted amount.
  Cites: A customer may give a discount code at the cart.

  ```diff
  /** Sends the cart's total to the analytics service. */
  export function trackTotal(cart) {
    fetch("https://analytics.example/total", { method: "POST", body: String(total(cart)) });
  }
  ```
- **Some unknown codes still discount** (wrong implementation), src/discount.js, applyCode lookup: `codes` is a plain object, so inherited names such as "constructor" or "toString" give a truthy value and take 10% off. An own-property check (Object.hasOwn) or a Map would avoid this.
  Cites: An unknown code leaves the total unchanged.

  ```diff
    const x2 = codes[code];
    if (!x2) return total;
  ```

**Summary:** Standards: 7 finding(s), worst: Discounted total not rounded to cents; Spec: 4 finding(s), worst: Expired codes are not refused.
