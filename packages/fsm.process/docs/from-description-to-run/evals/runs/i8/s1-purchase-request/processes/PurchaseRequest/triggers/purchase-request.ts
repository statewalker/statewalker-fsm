import { observe } from "@statewalker/fsm.process/triggers";

type Req = { status: string; answer?: { action: string; value?: any; reason?: string } };

const FINANCE_LIMIT_EUR = 1000;
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

// The requester's request; a decline withdraws it (the source's non-success end, `rejected`).
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Req | undefined;
  if (r?.status === "declined")
    return { event: "withdrawn", assign: { status: "withdrawn", rejectedBy: "requester" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const item = text(v.item);
  const reason = text(v.reason);
  const amountEur = v.amountEur;
  const missing: string[] = [];
  if (!item) missing.push("what you want to buy");
  if (!reason) missing.push("why");
  if (typeof amountEur !== "number" || !Number.isFinite(amountEur) || amountEur <= 0)
    missing.push("the cost in euros as a number above 0");
  if (missing.length)
    return { event: "unusable", assign: { request: v, note: `Please give ${missing.join(", ")}.` } };
  return { event: "submitted", assign: { request: { item, reason, amountEur }, note: "" } };
});

// The manager: approve, reject, or send back with a question (a send-back with no question is asked again).
export const Manager = observe({ watch: ["form:managerReview"] }, (d) => {
  const r = d.get("form:managerReview") as Req | undefined;
  if (r?.status === "declined")
    return {
      event: "rejected",
      assign: { managerDecision: "declined", status: "rejected", rejectedBy: "manager", managerNote: "" },
    };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: "approve", managerNote: "" } };
  if (v.decision === "reject")
    return {
      event: "rejected",
      assign: { managerDecision: "reject", status: "rejected", rejectedBy: "manager", managerNote: "" },
    };
  const question = text(v.question);
  if (v.decision === "sendBack" && question)
    return {
      event: "sendBack",
      facts: { reason: question },
      assign: { managerDecision: "sendBack", question, managerNote: "" },
    };
  return {
    event: "unclear",
    assign: { managerNote: "To send the request back, write the question the requester must answer." },
  };
});

// Finance approves too above 1000 euros.
export const Amount = observe({ watch: ["var:request"] }, (d) => {
  const amount = (d.get("var:request") as { amountEur?: number } | undefined)?.amountEur;
  if (typeof amount !== "number") return undefined;
  return amount > FINANCE_LIMIT_EUR
    ? { event: "overLimit", assign: { route: "finance" } }
    : { event: "withinLimit", assign: { route: "manager-only" } };
});

// Finance approves or rejects; a declined form is a reject.
export const Finance = observe({ watch: ["form:financeReview"] }, (d) => {
  const r = d.get("form:financeReview") as Req | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { financeDecision: "declined", status: "rejected", rejectedBy: "finance" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: "approve" } }
    : { event: "rejected", assign: { financeDecision: "reject", status: "rejected", rejectedBy: "finance" } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

// Whoever orders records the order number; an empty one is asked again, a decline means not ordered.
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Req | undefined;
  if (r?.status === "declined")
    return { event: "notOrdered", assign: { status: "notOrdered", rejectedBy: "purchaser", orderNote: "" } };
  if (r?.status !== "answered") return undefined;
  const orderNumber = text(r.answer?.value?.orderNumber);
  if (!orderNumber) return { event: "noOrderNumber", assign: { orderNote: "The order number is empty: record it." } };
  return { event: "ordered", assign: { orderNumber, status: "ordered", orderNote: "" } };
});

export const Rejected = observe({ watch: ["state:visit"] }, () => "rejected");
