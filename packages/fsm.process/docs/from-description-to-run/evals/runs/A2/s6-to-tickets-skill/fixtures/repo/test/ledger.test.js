import assert from "node:assert/strict";
import { test } from "node:test";
import { createApi } from "../src/api.js";
import { createStore } from "../src/store.js";
import { ledgerScreen } from "../src/ui.js";

test("an entry added through the API shows on the ledger screen in euros", () => {
  const handle = createApi(createStore());
  assert.equal(handle({ method: "POST", path: "/entries", body: { date: "2026-03-02", label: "Train", cents: 1250 } }).status, 201);
  const { body } = handle({ method: "GET", path: "/entries" });
  assert.match(ledgerScreen(body), /Train: 12\.50 €/);
});

test("an entry without whole cents is refused", () => {
  const handle = createApi(createStore());
  assert.equal(handle({ method: "POST", path: "/entries", body: { date: "2026-03-02", label: "Train", cents: 12.5 } }).status, 400);
});
