// PurchaseRequest's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
const WITHDRAWN = "withdrawn";
const DECLINED = "declined";
const REJECTED = "rejected";

// The requester's form, re-asked until item and reason are not blank; a decline ends the request (status withdrawn).
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: WITHDRAWN } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const item = String(v.item ?? "").trim();
  const reason = String(v.reason ?? "").trim();
  if (!item || !reason) return { event: "unusable", assign: { note: "Say what you want to buy and why." } };
  return { event: "submitted", assign: { request: { item, reason, amount: Number(v.amount) }, note: "" } };
});

// The manager's choice with text: a send-back carries its question as the reason the requester sees.
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: DECLINED } }; // an approver's decline rejects
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack")
    return { event: "sendBack", facts: { reason: String(v.question ?? "").trim() || "Say what to change." }, assign: { managerDecision: v.decision, question: String(v.question ?? "") } };
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: v.decision, question: "" } };
  return { event: "rejected", assign: { managerDecision: v.decision, question: "", status: REJECTED } };
});

// A decision from data: above the limit (1000 euros by default) goes to finance.
export const Amount = observe({ watch: ["var:request", "var:financeLimitEur"] }, (d) => {
  const amount = Number((d.get("var:request") as { amount?: unknown } | undefined)?.amount);
  const limit = Number(d.get("var:financeLimitEur") ?? 1000);
  return amount > limit ? { event: "aboveLimit", assign: { route: "finance" } } : { event: "withinLimit", assign: { route: "order" } };
});

// Finance approves or rejects; no send-back.
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: DECLINED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: v.decision } }
    : { event: "rejected", assign: { financeDecision: v.decision, status: REJECTED } };
});

// Whoever orders records the order number, re-asked until not blank; a decline ends the request (status withdrawn).
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: WITHDRAWN } };
  if (r?.status !== "answered") return undefined;
  const n = String(r.answer?.value?.orderNumber ?? "").trim();
  if (!n) return { event: "unusable", assign: { note: "Give the order number." } };
  return { event: "ordered", assign: { orderNumber: n, note: "" } };
});
