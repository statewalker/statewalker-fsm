import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const DECLINED = "declined";
const SUBMITTED = "submitted";
const ORDERED = "ordered";
const FINANCE = "finance";
const MANAGER = "manager";
const LIMIT_EUR = 1000;

// The requester fills in (or edits) the request; declining withdraws it.
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "reject", assign: { requestStatus: DECLINED } };
  return r?.status === "answered"
    ? { event: "submitted", assign: { request: r.answer?.value, requestStatus: SUBMITTED } }
    : undefined;
});

// The manager approves, rejects, or sends back with a question (a send-back needs the question).
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "reject", assign: { managerDecision: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const question = typeof v.question === "string" ? v.question.trim() : "";
    if (!question)
      return { event: "unusable", facts: { reason: "A send-back needs the question for the requester." } };
    return { event: "sendBack", facts: { reason: question }, assign: { question, managerDecision: v.decision } };
  }
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: v.decision } };
  return { event: "reject", assign: { managerDecision: v.decision } };
});

// Above 1000 euros finance must also approve.
export const Amount = observe({ watch: ["var:request"] }, (d) => {
  const amount = Number((d.get("var:request") as { amountEur?: number } | undefined)?.amountEur);
  if (!Number.isFinite(amount)) return undefined;
  return amount > LIMIT_EUR
    ? { event: "large", assign: { route: FINANCE } }
    : { event: "small", assign: { route: MANAGER } };
});

// Finance approves or rejects; a declined form is a rejection.
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined") return { event: "reject", assign: { financeDecision: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: v.decision } }
    : { event: "reject", assign: { financeDecision: v.decision } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

// Whoever orders records the order number; declining means it is not ordered.
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "reject", assign: { orderStatus: DECLINED } };
  const orderNumber = r?.status === "answered" ? String(r.answer?.value?.orderNumber ?? "").trim() : "";
  return orderNumber ? { event: "ordered", assign: { orderNumber, orderStatus: ORDERED } } : undefined;
});
