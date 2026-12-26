import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/export.js";
import { frostDay } from "../src/frost.js";
import { toPaper } from "../src/print.js";
import { rowsThatFit } from "../src/spacing.js";

const plan = { title: "Plot", beds: [{ name: "North", plant: "Beans", rows: 4 }] };

test("the frost day of a date in a common year", () => assert.equal(frostDay("2027-03-01"), 60));
test("rows follow the spacing", () => assert.equal(rowsThatFit(120, 30), 4));
test("a plan is exported as comma-separated text", () => assert.equal(toCsv(plan), "bed,plant,rows\nNorth,Beans,4"));
test("a plan is laid out for paper", () => assert.equal(toPaper(plan), "Plot\n\nNorth  4 x Beans"));
