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
git checkout -q -B "order-discount"
mkdir -p "$(dirname "src/discount.js")"
printf '%s' 'import { total } from "./order.js";

export function calc(lines, p) {
  if (p > 100) return null;
  const t = total(lines) / 100;
  return t - (t * p) / 100;
}

export function calcWithCurrency(lines, p, currency) {
  return `${calc(lines, p)} ${currency}`;
}
' > "src/discount.js"
git add -A
GIT_AUTHOR_DATE=2026-01-01T00:01:00Z GIT_COMMITTER_DATE=2026-01-01T00:01:00Z $G commit -q --allow-empty -m 'Add order discount

Closes #12'
cd "$OLDPWD_ROOT"
