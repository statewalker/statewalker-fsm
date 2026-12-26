# Builds the fake repository under review, shop/, with fixed dates so that commit ids are fixed.
# HEAD is the branch feature/shop-updates. What each fixed point shows:
#   main           three commits, the first citing issue #12 (tracker/issues/12.md)
#   before-export  two commits without an issue; docs/csv-export.md is the spec of the first
#   before-rename  one commit without an issue or a spec
#   HEAD           an empty diff;  any other name: a bad ref
set -e
rm -rf shop
git init -q -b main shop
cd shop
git config user.name "Shop Developer"
git config user.email dev@example.com
git config commit.gpgsign false
n=0
commit() {
  n=$((n + 1))
  git add -A
  GIT_AUTHOR_DATE="2026-01-0${n}T10:00:00Z" GIT_COMMITTER_DATE="2026-01-0${n}T10:00:00Z" git commit -q -m "$1" ${2:+-m "$2"}
}
mkdir -p src docs
cat > CODING_STANDARDS.md <<'X'
# Coding standards

- Money is an integer number of cents, never a fraction.
- Every exported function has a one-line comment saying what it returns.
- An amount and its currency travel as two parameters; do not wrap them in a type.
X
cat > CONTRIBUTING.md <<'X'
# Contributing

- A change of behaviour comes with a test beside the file it changes.
- `npm run lint` must pass: unused variables are errors.
X
cat > .eslintrc.json <<'X'
{ "rules": { "no-unused-vars": "error" } }
X
cat > docs/csv-export.md <<'X'
# CSV export of orders

- The file has one line per order: id, date, total.
- The first line names the columns.
X
cat > src/cart.js <<'X'
// Returns the subtotal of the items, in cents.
export function subtotal(items) {
  return items.reduce((sum, i) => sum + i.price * i.count, 0);
}
X
commit "Cart subtotal"
git checkout -q -b feature/shop-updates
cat > src/discount.js <<'X'
const codes = { WELCOME: { percent: 10, expires: "2026-12-31" } };

export function applyDiscount(total, currency, code, loyaltyLevel) {
  const found = codes[code];
  if (!found) throw new Error("Unknown discount code");
  return total - (total * found.percent) / 100;
}
X
commit "Add discount codes at checkout" "Closes #12"
git tag before-export
cat > src/export.js <<'X'
// Returns the orders as CSV text.
export function ordersToCsv(orders) {
  return orders.map((o) => [o.id, o.date, o.total].join(",")).join("\n");
}
X
commit "Export orders as CSV"
git tag before-rename
sed -i 's/(sum, i) => sum + i.price \* i.count/(sum, item) => sum + item.price * item.count/' src/cart.js
commit "Tidy the names in the cart"
