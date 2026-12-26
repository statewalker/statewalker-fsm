#!/bin/sh
# Makes each fake repository a git repository: its files as the first commit on main, then each further commit
# on its branch, at fixed dates (so ids are fixed).
set -e
G="git -c user.name=fixture -c user.email=fixture@example.org"
OLDPWD_ROOT="$(pwd)"
cd "repo"
git init -q -b main
git add -A
GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z $G commit -q --allow-empty -m "Initial state"
git checkout -q -B "cart-discount"
mkdir -p "$(dirname "src/cart.ts")"
printf '%s' '/** The cart'\''s total, in cents. */
export function total(items: { cents: number }[]): number {
  return items.reduce((sum, i) => sum + i.cents, 0);
}

export function discounted(items: any, d: number): number {
  return total(items) * (1 - d / 100);
}
' > "src/cart.ts"
git add -A
GIT_AUTHOR_DATE=2026-01-01T00:01:00Z GIT_COMMITTER_DATE=2026-01-01T00:01:00Z $G commit -q --allow-empty -m 'Add a discount to the cart (closes #42)'
cd "$OLDPWD_ROOT"
