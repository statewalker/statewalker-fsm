# Builds two git repositories under repos/, main plus the branch coupon-codes checked out, with fixed dates and authors
# so that commit ids are fixed. They differ in what the run finds in them:
#   shop   commits refer to issue #45; CODING_STANDARDS.md and CONTRIBUTING.md
#   plain  commits refer to nothing, no spec file in the repository; CONTRIBUTING.md only
set -eu
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_SYSTEM=/dev/null
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
commit() { GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q -m "$2"; }
build() { # <name> <a line added to the last commit's message>
  mkdir -p "repos/$1/src" "repos/$1/test"; ( cd "repos/$1"; git init -q -b main
  printf '# Orders\n\nPrices a shopper'"'"'s order.\n' > README.md
  printf '{\n  "name": "orders",\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n' > package.json
  cat > CONTRIBUTING.md <<'MD'
# Contributing

- A function that can fail returns `{ ok: false, error }`; it never throws.
- Every exported function has a test in `test/`.
- Amounts are whole cents, never fractions.
MD
  [ "$1" = shop ] && cat > CODING_STANDARDS.md <<'MD'
# Coding standards

- Names are whole words: no one-letter parameters.
- Modules use named exports only.
MD
  cat > src/order.js <<'JS'
export function subtotal(order) {
  return order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);
}
JS
  cat > test/order.test.js <<'JS'
import assert from "node:assert/strict";
import test from "node:test";
import { subtotal } from "../src/order.js";

test("the subtotal adds the lines", () => {
  assert.equal(subtotal({ lines: [{ price: 250, quantity: 2 }, { price: 100, quantity: 1 }] }), 600);
});
JS
  git add -A; commit "2026-01-05T09:00:00Z" "Price an order"
  git checkout -q -b coupon-codes
  cat > src/coupon.js <<'JS'
import { subtotal } from "./order.js";

const COUPONS = {
  WELCOME10: { percent: 10, expires: "2026-03-31" },
  SPRING25: { percent: 25, expires: "2026-05-31" },
};

export function applyCoupon(o, c) {
  const x = COUPONS[c];
  if (!x) {
    throw new Error("Unknown code.");
  }
  return subtotal(o) - x.percent;
}
JS
  git add -A; commit "2026-01-06T09:00:00Z" "Add coupon codes"
  cat >> src/coupon.js <<'JS'

export function loyaltyPoints(o) {
  return Math.floor(subtotal(o) / 100);
}
JS
  git add -A; commit "2026-01-07T09:00:00Z" "Count loyalty points at checkout${2:+

$2}" ); }
build shop "Closes #45"
build plain ""
