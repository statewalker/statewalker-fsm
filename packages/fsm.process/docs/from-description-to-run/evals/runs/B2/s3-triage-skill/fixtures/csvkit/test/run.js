import assert from "node:assert";
import { parse } from "../src/parse.js";

assert.deepEqual(parse("a,b\n1,2\n"), { header: ["a", "b"], rows: [["1", "2"]] });
console.log("ok");
