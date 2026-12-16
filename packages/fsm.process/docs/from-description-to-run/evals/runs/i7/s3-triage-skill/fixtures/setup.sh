# Builds the fakes in the fresh copy: the git repository (main, branches pr-15 and pr-19) and the
# tracker folder, written from processes/Triage/scripted/tracker.json (the stand-ins' copy).
set -e
cd repo
git init -q -b main . && git -c user.email=t@example.com -c user.name=t add -A && git -c user.email=t@example.com -c user.name=t commit -qm "initial"
git checkout -qb pr-15
sed -i 's/Unexpeted/Unexpected/' src/parser.js
printf 'import { test } from "node:test";\nimport assert from "node:assert";\nimport { parse } from "../src/parser.js";\ntest("spells the error", () => assert.throws(() => parse("}}"), /Unexpected token/));\n' > test/spelling.test.js
git -c user.email=jo@example.com -c user.name=jo commit -qam "Fix typo" && git add -A && git -c user.email=jo@example.com -c user.name=jo commit -qm "Add test" || true
git checkout -q main && git checkout -qb pr-19 && echo "// adapters" >> src/notes.js && git -c user.email=m@example.com -c user.name=maya commit -qam "Refactor storage" && git checkout -q main
cd ..
node -e '
const fs = require("fs"); const t = require(process.argv[1]);
fs.mkdirSync("tracker/items", { recursive: true });
fs.writeFileSync("tracker/config.json", JSON.stringify(t.config, null, 2));
for (const [n, i] of Object.entries(t.items)) fs.writeFileSync(`tracker/items/${n}.json`, JSON.stringify({ number: Number(n), ...i }, null, 2));
' "$WORK/processes/Triage/scripted/tracker.json"
