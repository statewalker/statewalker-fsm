import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const blank = (s: unknown) => typeof s !== "string" || s.trim() === "";

// The requester: a request with usable text goes to approval; a decline is a withdrawal.
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined")
    return { event: "withdrawn", assign: { rejectedBy: "requester", rejectAnswer: "withdrawn" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (blank(v.item) || blank(v.reason))
    return { event: "unusable", facts: { reason: "Say what you want to buy and why (the item and the reason cannot be empty)." } };
  return {
    event: "submitted",
    assign: { request: { item: v.item.trim(), reason: v.reason.trim(), amount: Number(v.amount) } },
  };
});

// The manager: approve, reject (a declined form rejects), or send back with a non-blank question.
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return {
      event: "reject",
      assign: { managerDecision: "reject", rejectedBy: "manager", rejectAnswer: "declined", comment: r.answer?.reason ?? "", managerNote: "" },
    };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack" && blank(v.question))
    return { event: "unclear", assign: { managerNote: "To send the request back, write the question for the requester." } };
  if (v.decision === "sendBack")
    return {
      event: "sendBack",
      facts: { reason: v.question.trim() },
      assign: { managerDecision: "sendBack", question: v.question.trim(), managerNote: "" },
    };
  if (v.decision === "approve")
    return { event: "approve", assign: { managerDecision: "approve", managerNote: "" } };
  return {
    event: "reject",
    assign: { managerDecision: "reject", rejectedBy: "manager", rejectAnswer: "rejected", comment: v.comment ?? "", managerNote: "" },
  };
});

// Above 1000 euros finance must approve too.
export const AmountCheck = observe({ watch: ["var:request"] }, (d) => {
  const amount = (d.get("var:request") as { amount?: number } | undefined)?.amount;
  if (typeof amount !== "number") return undefined;
  return amount > 1000 ? { event: "large", assign: { route: "finance" } } : { event: "small", assign: { route: "manager" } };
});

// Finance: approve or reject; a declined form rejects. No send-back.
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "reject", assign: { financeDecision: "reject", rejectedBy: "finance", rejectAnswer: "declined", comment: r.answer?.reason ?? "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { financeDecision: "approve" } };
  return { event: "reject", assign: { financeDecision: "reject", rejectedBy: "finance", rejectAnswer: "rejected", comment: v.comment ?? "" } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

// Whoever orders records the order number; a blank one is asked again; a decline means nothing was ordered.
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined")
    return { event: "notOrdered", assign: { rejectedBy: "purchaser", rejectAnswer: "notOrdered", orderNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (blank(v.orderNumber)) return { event: "unusable", assign: { orderNote: "The order number cannot be empty." } };
  return { event: "ordered", assign: { orderNumber: v.orderNumber.trim(), orderNote: "" } };
});

export const Rejected = observe({ watch: ["state:visit"] }, () => "rejected");
