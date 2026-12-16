import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const LIMIT_EUR = 1000;
const WITHDRAWN = "withdrawn";
const REJECTED_BY_MANAGER = "rejectedByManager";
const REJECTED_BY_FINANCE = "rejectedByFinance";
const NOT_ORDERED = "notOrdered";
const ORDERED = "ordered";
const DECLINED = "declined";
const ROUTE_FINANCE = "finance";
const ROUTE_MANAGER_ONLY = "manager-only";
const NO_QUESTION = "Sending back needs a question for the requester: write it in the question field.";
const NONE = "";

// The requester fills in (or edits) the request; a decline withdraws it.
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "reject", assign: { status: WITHDRAWN } };
  return r?.status === "answered"
    ? { event: "submitted", assign: { request: r.answer?.value } }
    : undefined;
});

// The manager approves, rejects, or sends back with a question; a decline rejects.
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return { event: "reject", assign: { managerDecision: DECLINED, status: REJECTED_BY_MANAGER, managerNote: NONE } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const question = typeof v.question === "string" ? v.question.trim() : "";
    if (!question) return { event: "unusable", assign: { managerNote: NO_QUESTION } };
    return {
      event: "sendBack",
      facts: { reason: question },
      assign: { managerDecision: v.decision, question, managerNote: NONE },
    };
  }
  if (v.decision === "approve")
    return { event: "approve", assign: { managerDecision: v.decision, managerNote: NONE } };
  return {
    event: "reject",
    assign: { managerDecision: v.decision, status: REJECTED_BY_MANAGER, managerNote: NONE },
  };
});

// Above 1000 euros finance must also approve.
export const Amount = observe({ watch: ["var:request", "state:visit"] }, (d) => {
  const amount = Number((d.get("var:request") as { amountEur?: number } | undefined)?.amountEur);
  if (!Number.isFinite(amount)) return undefined;
  return amount > LIMIT_EUR
    ? { event: "overLimit", assign: { route: ROUTE_FINANCE } }
    : { event: "withinLimit", assign: { route: ROUTE_MANAGER_ONLY } };
});

// Finance approves or rejects; no send-back. A decline rejects.
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "reject", assign: { financeDecision: DECLINED, status: REJECTED_BY_FINANCE } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: v.decision } }
    : { event: "reject", assign: { financeDecision: v.decision, status: REJECTED_BY_FINANCE } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

// Whoever orders records the order number; a decline means it was not ordered.
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "reject", assign: { status: NOT_ORDERED } };
  const orderNumber = r?.answer?.value?.orderNumber;
  return r?.status === "answered"
    ? { event: "ordered", assign: { orderNumber, status: ORDERED } }
    : undefined;
});
