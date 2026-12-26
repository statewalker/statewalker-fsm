import { observe } from "@statewalker/fsm.process/triggers";

export const CheckAmount = observe({ watch: ["var:amountEur", "var:financeThresholdEur"] }, (d) =>
  Number(d.get("var:amountEur")) > Number(d.get("var:financeThresholdEur")) ? "aboveThreshold" : "withinThreshold",
);
