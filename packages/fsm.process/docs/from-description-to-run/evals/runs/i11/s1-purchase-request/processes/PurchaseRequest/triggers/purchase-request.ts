import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const blank = (s: unknown) => typeof s !== "string" || s.trim() === "";

// The requester fills in (or edits) the request; a decline is a withdrawal.
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "withdrawn", assign: { status: "withdrawn", requestNote: "" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (blank(v.item) || blank(v.reason))
    return { event: "unusable", assign: { requestNote: "Say what you want to buy and why (not only spaces)." } };
  return {
    event: "submitted",
    assign: { request: { item: v.item, reason: v.reason, amountEur: v.amountEur }, requestNote: "" },
  };
});

// The manager approves, rejects (a declined form counts as a rejection) or sends back with a question.
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return { event: "reject", assign: { managerDecision: "declined", rejectedBy: "manager", status: "rejected", question: "", managerNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack" && blank(v.question))
    return { event: "unclear", assign: { managerNote: "To send the request back, write the question for the requester." } };
  if (v.decision === "sendBack")
    return { event: "sendBack", facts: { reason: v.question }, assign: { managerDecision: "sendBack", question: v.question, managerNote: "" } };
  if (v.decision === "approve")
    return { event: "approve", assign: { managerDecision: "approve", question: "", managerNote: "" } };
  return { event: "reject", assign: { managerDecision: "reject", rejectedBy: "manager", status: "rejected", question: "", managerNote: "" } };
});

// Above 1000 euros, finance must also approve.
export const Amount = observe({ watch: ["var:request"] }, (d) => {
  const amount = (d.get("var:request") as { amountEur?: number } | undefined)?.amountEur;
  if (typeof amount !== "number") return undefined;
  return amount > 1000 ? { event: "large", assign: { route: "finance" } } : { event: "small", assign: { route: "manager" } };
});

// Finance approves or rejects; a declined form counts as a rejection.
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "reject", assign: { financeDecision: "declined", rejectedBy: "finance", status: "rejected" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: "approve" } }
    : { event: "reject", assign: { financeDecision: "reject", rejectedBy: "finance", status: "rejected" } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");
export const Rejected = observe({ watch: ["state:visit"] }, () => "rejected");

// Whoever orders records the order number; a decline means the request is not ordered.
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "notOrdered", assign: { status: "notOrdered", orderNote: "" } };
  if (r?.status !== "answered") return undefined;
  const n = r.answer?.value?.orderNumber;
  if (blank(n)) return { event: "unusable", assign: { orderNote: "Record the order number (not only spaces)." } };
  return { event: "ordered", assign: { orderNumber: String(n).trim(), status: "ordered", orderNote: "" } };
});

export const Unfinished = observe({ watch: ["state:visit"] }, () => "rejected");
