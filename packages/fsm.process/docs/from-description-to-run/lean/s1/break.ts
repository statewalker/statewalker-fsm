// break.ts <model.json> <outdir>: the purchase request's model, broken in four ways, each a file of its own.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [model, out] = process.argv.slice(2);
type Any = any;
const breaks: Record<string, (step: (id: string) => Any) => void> = {
  // the route is right, the rule is not: finance is asked only 500 euros above the threshold
  "wrong-bound": (step) => {
    step("Amount").branches[0].when = "vars.amount > params.financeThreshold + 500.0";
    step("Amount").branches[0].example.amount = 2000;
  },
  // an edited request goes on without the manager's second look
  "edit-goes-on": (step) => {
    step("Edit").next.edited = "Amount";
  },
  // the buyer enters what it really cost: every route and every rule stays, the approvals were for another amount
  "price-at-order": (step) => {
    const s = step("Order");
    s.form.fields.push({
      name: "amount",
      type: "number",
      minimum: 0.01,
      description: "What it cost in the end, in euros.",
      example: 350,
    });
    s.answers[0].set.amount = "answer.amount";
    s.writes.push("amount");
  },
  // the threshold is read from the request as it was first filled in
  "first-amount": (step) => {
    step("Request").answers[0].set.firstAmount = "answer.amount";
    step("Request").writes.push("firstAmount");
    step("Amount").branches[0].when = "vars.firstAmount > params.financeThreshold";
    step("Amount").branches[0].example = { firstAmount: 1001 };
    step("Amount").branches[1].example = { firstAmount: 1000 };
    step("Amount").reads[0] = "firstAmount";
  },
};
for (const [name, change] of Object.entries(breaks)) {
  const m = JSON.parse(readFileSync(model, "utf8"));
  const p = m.processes[0];
  if (name === "first-amount") {
    const amount = p.cells.find((c: Any) => c.name === "amount");
    p.cells.push({
      ...structuredClone(amount),
      name: "firstAmount",
      description: "What it cost when first asked for, in euros.",
    });
  }
  change((id) => p.steps.find((s: Any) => s.id === id));
  mkdirSync(`${out}/${name}`, { recursive: true });
  writeFileSync(`${out}/${name}/model.json`, JSON.stringify(m, null, 2));
}
