# Makes the codebase a git repository with fixed ids, and the two PRs' branches (discount fix, refactor in progress).
set -e
export GIT_AUTHOR_NAME=dana-m GIT_AUTHOR_EMAIL=dana@shop.example GIT_COMMITTER_NAME=dana-m GIT_COMMITTER_EMAIL=dana@shop.example
export GIT_AUTHOR_DATE="2026-01-01T09:00:00Z" GIT_COMMITTER_DATE="2026-01-01T09:00:00Z"
cd repos/shop
git init -q -b main
git add -A && git commit -q -m "The shop's orders"
git checkout -q -b pr-51
node -e 'const fs=require("fs");let s=fs.readFileSync("src/orders.js","utf8");s=s.replace("return order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);","const full = order.lines.reduce((sum, line) => sum + line.price * line.quantity, 0);\n  return full * (1 - (order.discount ?? 0) / 100);");fs.writeFileSync("src/orders.js",s)'
cat > test/discount.test.js <<'T'
import assert from "node:assert/strict";
import test from "node:test";
import { orderTotal } from "../src/orders.js";

test("the total subtracts the discount", () => assert.equal(orderTotal({ discount: 10, lines: [{ price: 100, quantity: 1 }] }), 90));
T
git add -A && git commit -q -m "Apply the discount to the order total"
git checkout -q -b pr-52 main
echo "// refactor in progress" >> src/order-list.js
git commit -q -am "Refactor the order list"
git checkout -q main
