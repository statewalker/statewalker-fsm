# Builds the repositories under review, each with a branch ahead of main:
# - repos/orders: documents its standards; its commit closes issue 45 of tracker/;
# - repos/plain: documents no standards, references no issue and holds no spec file.
set -e
export GIT_AUTHOR_NAME=dev GIT_AUTHOR_EMAIL=dev@example.com GIT_COMMITTER_NAME=dev GIT_COMMITTER_EMAIL=dev@example.com
export GIT_AUTHOR_DATE="2026-01-05T10:00:00Z" GIT_COMMITTER_DATE="2026-01-05T10:00:00Z"
root=$(pwd)

start() {
  mkdir -p "$root/repos/$1/src"
  cd "$root/repos/$1"
  git init -q -b main .
  git config commit.gpgsign false
  printf '# Orders\n\nTotals and invoices of orders.\n' > README.md
  cat > src/invoice.js <<'JS'
/** The invoice text of an order total, in euros. */
export function invoice(total) {
  return `Total: ${total} EUR`;
}
JS
}

change() {
  git checkout -q -b "$1"
  cat > src/discount.js <<'JS'
export function applyDiscount(total) {
  const d = total > 100 ? total * 0.1 : 0;
  return total - d;
}
JS
  cat > src/invoice.js <<'JS'
/** The invoice text of an order total, in euros. */
export function invoice(total) {
  const d = total > 100 ? total * 0.1 : 0;
  return `Total: ${total - d} EUR`;
}
JS
  git add -A
  git commit -q -m "$2" ${3:+-m "$3"}
}

start orders
printf '# Coding standards\n\n- Every exported function has a JSDoc comment.\n- Names are whole words.\n' > CODING_STANDARDS.md
printf '# Contributing\n\nFollow CODING_STANDARDS.md. Keep one change per pull request.\n' > CONTRIBUTING.md
git add -A
git commit -q -m "Invoices"
change feature/order-discount "Add order discounts" "Closes #45"

start plain
git add -A
git commit -q -m "Invoices"
change tidy-totals "Add order discounts"
