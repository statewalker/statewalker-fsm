import assert from "node:assert/strict";
import { test } from "node:test";
import { renderMemberLoans } from "../src/ui/member-loans.mjs";

test("a returned Loan is shown as returned", () => {
  const html = renderMemberLoans({ name: "Ada" }, [
    { title: "Emma", started_at: "2026-01-02T09:00:00Z", returned_at: "2026-01-09T09:00:00Z" },
  ]);
  assert.match(html, /returned/);
});
