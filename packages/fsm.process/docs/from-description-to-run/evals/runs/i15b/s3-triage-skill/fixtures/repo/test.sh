#!/bin/sh
# Runs the project's checks.
node --input-type=module -e '
import { pageOf } from "./src/paginate.js";
const r = pageOf([1,2,3,4], 1, 2);
if (JSON.stringify(r) !== "[3,4]") { console.error("pageOf(1,2) =", JSON.stringify(r)); process.exit(1); }
console.log("ok");'
