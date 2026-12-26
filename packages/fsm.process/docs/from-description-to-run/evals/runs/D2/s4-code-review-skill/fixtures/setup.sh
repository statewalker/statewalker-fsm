#!/bin/sh
# Makes each fake repository a git repository: its files as the first commit on main, then each further commit
# on its branch, at fixed dates (so ids are fixed).
set -e
G="git -c user.name=fixture -c user.email=fixture@example.org"
(cd "repo" && git init -q -b main && git add -A && GIT_AUTHOR_DATE=2026-01-01T00:00:00Z GIT_COMMITTER_DATE=2026-01-01T00:00:00Z $G commit -q --allow-empty -m "Initial state"
  && git checkout -q -B "discount-codes"
  && mkdir -p "$(dirname "src/discount.ts")" && printf '%s' 'export function applyDiscount(total: number, code: string, amount: number, expired: boolean) {
  if (expired) throw "expired";
  return total - amount;
}
' > "src/discount.ts"
  && git add -A && GIT_AUTHOR_DATE=2026-01-01T00:01:00Z GIT_COMMITTER_DATE=2026-01-01T00:01:00Z $G commit -q --allow-empty -m 'Add discount codes to orders (#45)'
)
