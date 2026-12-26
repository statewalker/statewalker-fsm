#!/usr/bin/env bash
# Runs in the copy of fixtures/ made for each run: the shop becomes a git repository with the pull requests' branches.
set -e
cd "$(dirname "$0")"
export GIT_AUTHOR_NAME=shop GIT_AUTHOR_EMAIL=shop@example.com GIT_COMMITTER_NAME=shop GIT_COMMITTER_EMAIL=shop@example.com
export GIT_AUTHOR_DATE=2026-08-01T09:00:00Z GIT_COMMITTER_DATE=2026-08-01T09:00:00Z
g() { git -C repos/shop -c commit.gpgsign=false "$@"; }
git init -q -b main repos/shop
g add -A && g commit -q -m "The shop: cart, VAT, orders"
g checkout -q -b vat-rounding
sed -i.bak 's/Math.floor/Math.round/' repos/shop/src/vat.js && rm repos/shop/src/vat.js.bak
cat > repos/shop/test/vat.test.js <<'T'
import assert from "node:assert/strict";
import { test } from "node:test";
import { vat } from "../src/vat.js";

test("VAT is rounded to the nearest cent", () => assert.equal(vat(105, 0.19), 20));
T
g add -A && g commit -q -m "Round VAT to the nearest cent"
g diff main vat-rounding > .server/48.diff
g checkout -q main && g checkout -q -b tidy-orders
sed -i.bak 's/^\/\/ The orders placed/\/\/ Orders placed/' repos/shop/src/orders.js && rm repos/shop/src/orders.js.bak
g add -A && g commit -q -m "Tidy the order module"
g diff main tidy-orders > .server/49.diff
g checkout -q main
