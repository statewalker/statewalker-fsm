# Builds repos/shop: a small repository with documented standards, a local issue tracker and a branch to review.
set -e
mkdir -p repos/shop && cd repos/shop
export GIT_AUTHOR_NAME=Dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=Dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE="2026-01-05T10:00:00Z" GIT_COMMITTER_DATE="2026-01-05T10:00:00Z"
git init -q -b main .
mkdir -p src docs .scratch/issues
cat > README.md <<'EOF'
# Shop

Orders for a small shop, in plain JavaScript modules.
EOF
cat > CODING_STANDARDS.md <<'EOF'
# Coding standards

- Use named exports only; never `export default`.
- Every exported function has a one-line JSDoc comment.
- Throw `ShopError` for invalid input, never a bare `Error`.
EOF
cat > docs/issue-tracker.md <<'EOF'
# Issue tracker

Issues are Markdown files in this repository. Issue `#N` is the file `.scratch/issues/N.md`: read it to fetch the issue.
There is no remote tracker and no CLI.
EOF
cat > .scratch/issues/12.md <<'EOF'
# 12: Order totals

- The total of an order is the sum of quantity times unit price over its lines.
- The total includes tax at the rate given by the order's `taxRate`.
- An order without lines is invalid input and is refused.
EOF
cat > src/errors.js <<'EOF'
/** An error caused by invalid shop data. */
export class ShopError extends Error {}
EOF
git add -A && git commit -q -m "Start the shop"
git checkout -q -b order-totals
export GIT_AUTHOR_DATE="2026-01-06T10:00:00Z" GIT_COMMITTER_DATE="2026-01-06T10:00:00Z"
cat > src/totals.js <<'EOF'
export default function calc(o) {
  if (!o.lines.length) throw new Error("no lines");
  let x = 0;
  for (const l of o.lines) x += l.quantity * l.unitPrice;
  return x;
}
EOF
git add -A && git commit -q -m "Add order totals" -m "Closes #12"
export GIT_AUTHOR_DATE="2026-01-06T11:00:00Z" GIT_COMMITTER_DATE="2026-01-06T11:00:00Z"
cat > src/csv.js <<'EOF'
/** Writes the orders as CSV. */
export function ordersToCsv(orders) {
  return orders.map((o) => `${o.id},${o.customer}`).join("\n");
}
EOF
git add -A && git commit -q -m "Export the orders as CSV"
