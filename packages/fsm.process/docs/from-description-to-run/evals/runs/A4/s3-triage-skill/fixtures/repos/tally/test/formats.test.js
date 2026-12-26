import assert from "node:assert/strict";
import { test } from "node:test";
import { toCsv } from "../src/formats/csv.js";
import { toTable } from "../src/formats/table.js";

const entries = [
  { date: "2026-03-02", project: "atlas", minutes: 90 },
  { date: "2026-03-03", project: "birch", minutes: 45 },
];

test("csv starts with its header", () => {
  assert.equal(toCsv(entries).split("\n")[0], "date,project,minutes");
});

test("the table has a line per entry", () => {
  assert.equal(toTable(entries).split("\n").length, 2);
});
