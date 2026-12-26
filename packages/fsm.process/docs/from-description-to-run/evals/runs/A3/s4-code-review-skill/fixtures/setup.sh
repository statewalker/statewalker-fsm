#!/bin/sh
# Builds the two repositories in this folder: repos/shop (its commit closes an issue) and repos/notes (no issue, no spec, no standards).
set -e
export GIT_AUTHOR_NAME=dana GIT_AUTHOR_EMAIL=dana@example.com GIT_COMMITTER_NAME=dana GIT_COMMITTER_EMAIL=dana@example.com
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
commit() {
  git add -A
  GIT_AUTHOR_DATE="$1" GIT_COMMITTER_DATE="$1" git commit -q -m "$2"
}

mkdir -p repos/shop/src repos/shop/docs/agents repos/notes/src repos/notes/docs/agents

cd repos/shop
git init -q -b main
cat > package.json <<'EOF'
{ "name": "shop", "version": "1.0.0", "type": "module" }
EOF
cat > CODING_STANDARDS.md <<'EOF'
# Coding standards

- Money is kept in cents, as an integer, and its variable name ends in `Cents`.
- Every exported function has a one-line comment saying what it returns.
EOF
cat > CONTRIBUTING.md <<'EOF'
# Contributing

- One commit serves one issue; name it in the message.
- New behaviour comes with a test under `test/`.
EOF
cat > docs/errors.md <<'EOF'
# Errors

- Throw an `Error`, never a string.
- The message names the value that was refused.
EOF
cat > docs/agents/issue-tracker.md <<'EOF'
# Issue tracker

Issues live in GitHub, in `acme/shop`. Read one with the `gh` command, always naming the repository:

    gh issue view <number> -R acme/shop --json number,title,body

`#12` in a commit message is issue 12.
EOF
cat > src/cart.js <<'EOF'
// Returns the total of the order, in cents.
export function total(order) {
  return order.items.reduce((sumCents, item) => sumCents + item.priceCents, 0);
}
EOF
commit "2026-01-05T10:00:00Z" "Total of a cart"
git checkout -q -b gift-wrap
cat > src/cart.js <<'EOF'
import { discount } from "./discount.js";

// Returns the total of the order, in cents.
export function total(order) {
  let sum = order.items.reduce((sumCents, item) => sumCents + item.priceCents, 0);
  if (order.giftWrap) {
    const x2 = order.items.length * 400;
    sum += x2;
  }
  return sum - discount(order.code, sum);
}

export function setGiftMessage(order, message) {
  if (message.length > 140) throw "message too long";
  order.giftMessage = message;
}
EOF
cat > src/discount.js <<'EOF'
export function discount(code, sum) {
  if (code === "WELCOME") return Math.round(sum / 10);
  return 0;
}
EOF
commit "2026-01-06T10:00:00Z" "Add gift wrap to the cart (closes #12)"
cd ../..

cd repos/notes
git init -q -b main
cat > docs/agents/issue-tracker.md <<'EOF'
# Issue tracker

Issues live in GitHub, in `acme/notes`. Read one with the `gh` command, always naming the repository:

    gh issue view <number> -R acme/notes --json number,title,body
EOF
cat > src/search.js <<'EOF'
export function search(notes, text) {
  return notes.filter((note) => note.text.includes(text));
}
EOF
commit "2026-01-05T10:00:00Z" "Search notes by text"
git checkout -q -b tags
cat > src/search.js <<'EOF'
export function search(notes, text) {
  return notes.filter((note) => note.text.includes(text));
}

export function searchByTag(notes, tag) {
  return notes.filter((note) => note.tags.includes(tag));
}
EOF
commit "2026-01-06T10:00:00Z" "Search notes by tag"
