---
title: Validate a configuration
description: "Check a configuration with @statewalker/fsm-validator's 25 rules, in the page."
---

[`@statewalker/fsm-validator`](/packages/fsm-validator/) checks a configuration before it runs:
lexical rules (keys and names), structural ones (initial states, dangling targets, leaf states
without events) and semantic ones (reachability, events no parent handles). The runtime
accepts a broken configuration silently, so a typo shows up as a machine that stalls; the
validator finds it from the configuration alone.

The validator also reads what the runtime ignores: each leaf state's `events`, the events it
can raise and when. This order has one typo, `Shiping` for `Shipping`: the report names the
target that does not resolve and the state no transition reaches. Fix it and validate again.

```js cell
import { serializeProcessConfig } from "@statewalker/fsm-charts";

const source = view(
  Inputs.textarea({
    label: "Configuration",
    rows: 20,
    width: "100%",
    monospace: true,
    submit: "Validate",
    value: serializeProcessConfig({
      key: "Order",
      transitions: [
        ["", "*", "Cart"],
        ["Cart", "checkout", "Payment"],
        ["Payment", "paid", "Shiping"],
        ["Shipping", "shipped", ""],
        ["*", "cancel", "Cancelled"],
        ["Cancelled", "*", ""],
      ],
      states: [
        { key: "Cart", events: { checkout: "the customer confirms the cart", cancel: "the customer leaves" } },
        { key: "Payment", events: { paid: "the payment provider accepts the payment", cancel: "the payment is refused" } },
        { key: "Shipping", events: { shipped: "the carrier picks the parcel up" } },
        { key: "Cancelled", events: { done: "the order is closed" } },
      ],
    }),
  }),
);
```

```ts cell
import { buildReport, formatReport, ruleDefinitions, validate } from "@statewalker/fsm-validator";

let output;
try {
  const result = validate(JSON.parse(source));
  const report = buildReport(result, ruleDefinitions);
  output = html`<p><strong>${result.valid ? "Valid" : "Not valid"}</strong>: ${result.errors.length} errors, ${result.warnings.length} warnings, ${result.review.length} to review.</p>
  <pre class="fsm-log fsm-report" tabindex="0" aria-label="Validation report">${formatReport(report)}</pre>`;
} catch (error) {
  output = html`<p role="alert">Not JSON: ${(error as Error).message}</p>`;
}
display(output);
```
