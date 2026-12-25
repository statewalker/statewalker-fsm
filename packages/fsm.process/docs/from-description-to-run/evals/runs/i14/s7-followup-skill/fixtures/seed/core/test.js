// The test suite CI runs (`node test.js`): every file under test/ plus the checks here.
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const cache = require("./src/tokenCache");

cache.clear();
cache.put("t1", "ana", 1000, 0);
assert.strictEqual(cache.get("t1", 10), "ana");
assert.strictEqual(cache.get("t1", 2000), undefined);

const dir = path.join(__dirname, "test");
if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).sort()) if (f.endsWith(".js")) { cache.clear(); require(path.join(dir, f)); }
console.log("ok");
