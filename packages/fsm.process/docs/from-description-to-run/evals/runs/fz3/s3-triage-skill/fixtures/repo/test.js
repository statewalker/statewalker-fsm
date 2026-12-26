import assert from "node:assert/strict";
import { wateringDays } from "./src/schedule.js";
import { spacing } from "./src/spacing.js";
import { toTable } from "./src/table.js";

assert.equal(wateringDays("2026-05-01", 3, 4).length, 4);
assert.equal(spacing("tomato"), 50);
assert.throws(() => spacing("cactus"), /unknown crop/);
assert.equal(toTable([{ crop: "carrot", bed: "A, left", planted: "2026-04-02" }]), 'crop,bed,planted\ncarrot,"A, left",2026-04-02');
console.log("ok");
