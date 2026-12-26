# Builds the repository under review: `main`, and the branch `checkout-codes` with three commits.
# From `main`: the commits refer to #42 (in the tracker) and #99 (not in it).
# From HEAD~2: #99 only. From HEAD~1: no issue. From HEAD: an empty diff. Dates are fixed, so ids are too.
set -e
mkdir -p repo && cd repo
git init -q -b main .
git config user.name "Fixture" && git config user.email "fixture@example.invalid"
git config commit.gpgsign false
save() { git add -A && GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q -m "$2" ${3:+-m "$3"}; }

mkdir -p src specs product
cat > CODING_STANDARDS.md <<'T'
# Coding standards

- Money is held in integer cents, never in floats.
- Every exported function has a JSDoc comment.
T
cat > CONTRIBUTING.md <<'T'
# Contributing

- Write commit subjects in the imperative.
- Formatting is done by the formatter; do not discuss it in review.
T
cat > specs/search.md <<'T'
# Product search

The search box finds products by name.
T
cat > product/discounts.md <<'T'
# Discounts, as the product team wrote them

- A valid code lowers the total by its percentage.
- A code past its expiry date is refused.
- The total is never below zero.
T
cat > src/checkout.js <<'T'
/** The total of the cart's items, in cents. */
export function total(items) {
  return items.reduce((sum, i) => sum + i.cents * i.count, 0);
}
T
save "2026-01-05T10:00:00Z" "Add the checkout total"

git checkout -q -b checkout-codes
cat >> src/checkout.js <<'T'

export function applyCode(items, code) {
  const euros = total(items) / 100;
  return euros - euros * (code.percent / 100);
}

export function loyaltyPoints(items) {
  return Math.floor(total(items) / 100);
}
T
save "2026-01-06T10:00:00Z" "Apply discount codes at checkout" "Closes #42"
sed -i 's|return euros - euros \* (code.percent / 100);|return Number((euros - euros * (code.percent / 100)).toFixed(2));|' src/checkout.js
save "2026-01-07T10:00:00Z" "Round the discounted total" "Refs #99"
sed -i 's|loyaltyPoints|points|' src/checkout.js
save "2026-01-08T10:00:00Z" "Shorten a function name"
