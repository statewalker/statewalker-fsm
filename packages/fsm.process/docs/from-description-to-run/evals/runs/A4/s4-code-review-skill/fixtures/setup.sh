#!/bin/sh
# Builds repos/shop (a git repository on the branch discount-codes, two commits after main) and repos/tracker (its issues).
set -e
mkdir -p repos/shop/src repos/shop/docs/agents repos/tracker
cd repos/shop
git init -q -b main .
git config user.name "Shop dev"
git config user.email "dev@shop.example"

cat > package.json <<'EOF'
{ "name": "shop", "version": "1.4.0", "type": "module", "private": true }
EOF

cat > README.md <<'EOF'
# shop

The cart of the web shop.
EOF

cat > CONTRIBUTING.md <<'EOF'
# Contributing

## Code

- Every exported function has a JSDoc comment saying what it returns.
- No `console.log` under `src/`: use `log` from `src/log.js`.
- Money is an integer number of cents, never a float.

## Commits

- Reference the issue a commit serves (`Closes #12`).
EOF

cat > docs/agents/issue-tracker.md <<'EOF'
# Issue tracker

Issues are Markdown files in the folder `../tracker`, beside this repository's root, one per issue, named by
its number. To fetch issue `#12`, read `../tracker/12.md` (from the repository's root). An issue without a file
does not exist.
EOF

cat > src/log.js <<'EOF'
/** Writes one line to the application log. Returns nothing. */
export function log(message) {
  process.stderr.write(`${message}\n`);
}
EOF

cat > src/cart.js <<'EOF'
/** Returns the cart's subtotal in cents. */
export function subtotal(cart) {
  return cart.items.reduce((sum, item) => sum + item.cents * item.quantity, 0);
}

/** Returns the cart's total in cents. */
export function total(cart) {
  return subtotal(cart);
}
EOF

cat > ../tracker/17.md <<'EOF'
# 17: Show the delivery date in the cart

Status: open

The cart page shows the earliest delivery date of its items.
EOF

cat > ../tracker/42.md <<'EOF'
# 42: Discount codes in the cart

Status: open

A customer can apply a discount code to the cart.

## Requirements

- A code takes its percentage off the cart's subtotal, rounded down to a whole cent.
- An expired code is refused with the error "code expired".
- An unknown code is refused with the error "unknown code".
- Only one code can be applied to a cart; applying a second one replaces the first.
EOF

export GIT_AUTHOR_DATE="2026-03-02T09:00:00Z" GIT_COMMITTER_DATE="2026-03-02T09:00:00Z"
git add -A
git commit -q -m "Cart with subtotal and total"

git checkout -q -b discount-codes

cat > src/discounts.js <<'EOF'
const codes = [
  { code: "SPRING10", percent: 10, expires: "2026-05-31" },
  { code: "WELCOME5", percent: 5, expires: "2027-01-01" },
];

/** Returns the discount of a code, or throws when the code is unknown. */
export function findDiscount(code) {
  const found = codes.find((c) => c.code === code);
  if (!found) throw new Error("unknown code");
  return found;
}
EOF

cat > src/cart.js <<'EOF'
import { findDiscount } from "./discounts.js";

/** Returns the cart's subtotal in cents. */
export function subtotal(cart) {
  return cart.items.reduce((sum, item) => sum + item.cents * item.quantity, 0);
}

export function applyDiscount(cart, code) {
  const discount = findDiscount(code);
  console.log("applying", code);
  return { ...cart, discounts: [...(cart.discounts ?? []), discount] };
}

/** Returns the cart's total in cents. */
export function total(cart) {
  return (cart.discounts ?? []).reduce((sum, d) => sum - sum * (d.percent / 100), subtotal(cart));
}
EOF

export GIT_AUTHOR_DATE="2026-03-04T10:00:00Z" GIT_COMMITTER_DATE="2026-03-04T10:00:00Z"
git add -A
git commit -q -m "Add discount codes to the cart" -m "Closes #42"

cat > src/loyalty.js <<'EOF'
import { total } from "./cart.js";

/** Returns the loyalty points the cart earns: one per full euro. */
export function loyaltyPoints(cart) {
  return Math.floor(total(cart) / 100);
}
EOF

export GIT_AUTHOR_DATE="2026-03-04T11:30:00Z" GIT_COMMITTER_DATE="2026-03-04T11:30:00Z"
git add -A
git commit -q -m "Count loyalty points"
