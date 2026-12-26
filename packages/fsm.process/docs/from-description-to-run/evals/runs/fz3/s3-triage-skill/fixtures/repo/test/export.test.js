import assert from "node:assert/strict";
import { test } from "node:test";
import { downloadCustomers } from "../src/customers/download.js";
import { toCsv } from "../src/export/csv.js";

test("an export of no order is the header alone", () => assert.equal(toCsv([]), "number,customer,total"));
test("customers are downloaded as CSV", () =>
  assert.equal(downloadCustomers([{ name: "Doe, Jane", email: "jane@example.com" }]), 'name,email\n"Doe, Jane",jane@example.com'));
