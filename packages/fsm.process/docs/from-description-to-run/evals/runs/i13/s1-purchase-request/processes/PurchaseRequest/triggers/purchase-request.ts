import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Purchase = { item?: string; reason?: string; amountEur?: number };

const WITHDRAWN = "withdrawn";
const MANAGER_DECLINED = "managerDeclined";
const MANAGER_REJECTED = "rejectedByManager";
const FINANCE_DECLINED = "financeDeclined";
const FINANCE_REJECTED = "rejectedByFinance";
const NOT_ORDERED = "notOrdered";
const ORDERED = "ordered";
const NEEDS_QUESTION = "Sending the request back needs a question for the requester.";

/** The requester's request (first visit, or edited after a send-back); a decline withdraws it. */
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return "withdrawn";
  return r?.status === "answered" ? { event: "submitted", assign: { request: r.answer?.value } } : undefined;
});

/** The requester's decline ends the request unapproved. */
export const Withdrawn = observe({ watch: ["state:visit"] }, () => ({
  event: "rejected",
  assign: { status: WITHDRAWN },
}));

/** The manager's decision: a send-back needs a question, asked again until given. */
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { managerDecision: "declined", status: MANAGER_DECLINED, note: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const q = typeof v.question === "string" ? v.question.trim() : "";
    if (!q) return { event: "unclear", assign: { note: NEEDS_QUESTION } };
    return { event: "sendBack", facts: { reason: q }, assign: { managerDecision: v.decision, question: q, note: "" } };
  }
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: v.decision, note: "" } };
  return { event: "rejected", assign: { managerDecision: v.decision, status: MANAGER_REJECTED, note: "" } };
});

/** Above the threshold, finance must also approve. */
export const Amount = observe({ watch: ["var:request", "var:financeThresholdEur"] }, (d) => {
  const amount = Number((d.get("var:request") as Purchase | undefined)?.amountEur);
  const threshold = Number(d.get("var:financeThresholdEur") ?? 1000);
  if (!Number.isFinite(amount)) return undefined;
  return amount > threshold
    ? { event: "overThreshold", assign: { route: "finance" } }
    : { event: "withinThreshold", assign: { route: "managerOnly" } };
});

/** Finance approves or rejects; a decline is a rejection. */
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { financeDecision: "declined", status: FINANCE_DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: v.decision } }
    : { event: "rejected", assign: { financeDecision: v.decision, status: FINANCE_REJECTED } };
});

/** One exit for both approval routes. */
export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

/** The purchaser records the order number; a decline leaves the request unordered. */
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: NOT_ORDERED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "ordered", assign: { orderNumber: String(v.orderNumber).trim(), status: ORDERED } } : undefined;
});
