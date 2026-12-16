const assert = require("assert");
const { toCSV, toJSON } = require("../src/export.js");
assert.strictEqual(toCSV([]), "");
assert.strictEqual(toCSV([{ a: 1 }, { a: 2 }]).split("\n")[0], "a");
assert.deepStrictEqual(JSON.parse(toJSON([{ a: 1 }])), [{ a: 1 }]);
console.log("export: ok");
