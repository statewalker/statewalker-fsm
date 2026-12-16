// StandardsReview triggers. StandardsCheck checks what the summary line reads (the count, the worst finding) and the
// report; an unusable value goes back to the agent, at most three tries in all.
import { observe } from "@statewalker/fsm.process/triggers";

const MAX_TRIES = 3;

export const StandardsCheck = observe(
  { watch: ["var:findings", "var:worst", "file:/standards.md", "var:tries"] },
  (d) => {
    const report = String(d.get("file:/standards.md") ?? "").trim();
    const raw = String(d.get("var:findings") ?? "").replace(/["'`\s]/g, "");
    const findings = /^\d+$/.test(raw) ? Number(raw) : NaN;
    const worst = String(d.get("var:worst") ?? "").trim();
    let problem = "";
    if (!report) problem = "standards.md is empty.";
    else if (Number.isNaN(findings)) problem = `findings is "${raw}", not a whole number.`;
    else if (findings > 0 && (!worst || /^none$/i.test(worst))) problem = `findings is ${findings} but worst names no finding.`;
    const tries = ((d.get("var:tries") as number | undefined) ?? 0) + 1;
    if (!problem) return { event: "checked", assign: { result: { findings, worst: findings > 0 ? worst : "none" }, tries } };
    if (tries >= MAX_TRIES) return { event: "checkFailed", assign: { tries, problem } };
    return { event: "sendBack", facts: { reason: problem }, assign: { tries, problem } };
  },
);

export const StandardsTimedOut = observe({ watch: ["state:visit"] }, () => "failed");

export const StandardsPublish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "published" : undefined));
