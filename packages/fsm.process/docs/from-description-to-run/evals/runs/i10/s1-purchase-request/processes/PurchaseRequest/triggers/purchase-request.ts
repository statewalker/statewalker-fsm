// The PurchaseRequest process's triggers: each reads its state's form (or data) and returns the
// event the answer decides, assigning what it gives.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const LIMIT_EUR = 1000;
const blank = (s: unknown) => typeof s !== "string" || s.trim() === "";

/** The requester's request; blank text is asked again, a declined form withdraws the request. */
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return "withdrawn";
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (blank(v.item) || blank(v.reason))
    return { event: "incomplete", assign: { note: "Say what you want to buy and why: both were required and one was blank." } };
  return {
    event: "submitted",
    assign: { request: { item: v.item.trim(), reason: v.reason.trim(), amountEur: Number(v.amountEur) }, note: "" },
  };
});

/** A withdrawn request ends as rejected, saying so. */
export const Withdrawn = observe({ watch: ["state:visit"] }, () => ({
  event: "rejected",
  assign: { status: "withdrawn", rejectedBy: "requester" },
}));

/** The manager's decision; a send-back with no question is asked again. */
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { managerDecision: "declined", status: "rejected", rejectedBy: "manager", question: "", reviewNote: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack" && blank(v.question))
    return { event: "unclear", assign: { reviewNote: "To send the request back, write the question the requester must answer." } };
  if (v.decision === "sendBack")
    return { event: "sendBack", facts: { reason: v.question.trim() }, assign: { managerDecision: "sendBack", question: v.question.trim(), reviewNote: "" } };
  if (v.decision === "approve")
    return { event: "approve", assign: { managerDecision: "approve", question: "", reviewNote: "" } };
  return { event: "rejected", assign: { managerDecision: "reject", status: "rejected", rejectedBy: "manager", question: "", reviewNote: "" } };
});

/** Above 1000 euros finance must also approve. */
export const Amount = observe({ watch: ["var:request"] }, (d) => {
  const amount = (d.get("var:request") as { amountEur?: number } | undefined)?.amountEur;
  if (typeof amount !== "number" || Number.isNaN(amount)) return undefined;
  return amount > LIMIT_EUR
    ? { event: "overLimit", assign: { route: "finance" } }
    : { event: "withinLimit", assign: { route: "manager" } };
});

/** Finance approves or rejects; a declined form rejects. */
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { financeDecision: "declined", status: "rejected", rejectedBy: "finance" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { financeDecision: "approve" } };
  return { event: "rejected", assign: { financeDecision: "reject", status: "rejected", rejectedBy: "finance" } };
});

/** Every path to approval leaves on one event. */
export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

/** The purchaser records the order number; a blank one is asked again, a declined form ends unordered. */
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { status: "notOrdered", rejectedBy: "purchaser" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (blank(v.orderNumber))
    return { event: "incomplete", assign: { orderNote: "Record the order number: it was blank." } };
  return { event: "ordered", assign: { orderNumber: v.orderNumber.trim(), status: "ordered", orderNote: "" } };
});
