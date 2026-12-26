// PurchaseRequest's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
const FINANCE_LIMIT_EUR = 1000; // "above 1000 euros": 1000 itself needs no finance

// The requester's form, re-asked until item and reason are not blank; a decline ends the request.
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: "withdrawn" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  const missing: string[] = [];
  if (!String(v.item ?? "").trim()) missing.push("what you want to buy");
  if (!String(v.reason ?? "").trim()) missing.push("why");
  if (missing.length) return { event: "unusable", assign: { requestNote: `Say ${missing.join(" and ")}.` } };
  return {
    event: "submitted",
    assign: { request: { item: String(v.item).trim(), reason: String(v.reason).trim(), amountEur: Number(v.amountEur) }, requestNote: "" },
  };
});

// The manager's choice: approve, reject, or send back; the question reaches the requester as the reason.
export const ManagerReview = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: "declined" } }; // an approver's decline rejects
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack")
    return { event: "sendBack", facts: { reason: String(v.question ?? "").trim() || "Say what to change." }, assign: { managerDecision: "sendBack", question: String(v.question ?? "") } };
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: "approve", question: "" } };
  return { event: "rejected", assign: { managerDecision: "reject", question: "", status: "managerRejected" } };
});

// Finance only above 1000 euros; an absent amount reads as not above.
export const Amount = observe({ watch: ["var:request"] }, (d) => {
  const amount = Number((d.get("var:request") as { amountEur?: unknown } | undefined)?.amountEur);
  return amount > FINANCE_LIMIT_EUR ? { event: "above", assign: { route: "finance" } } : { event: "atMost", assign: { route: "manager" } };
});

// Finance approves or rejects; no send-back.
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: "declined" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: "approve" } }
    : { event: "rejected", assign: { financeDecision: "reject", status: "financeRejected" } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

// The orderer records the order number, re-asked while blank; a decline ends the request unordered.
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: "cancelled" } };
  if (r?.status !== "answered") return undefined;
  const n = String(r.answer?.value?.orderNumber ?? "").trim();
  if (!n) return { event: "unusable", assign: { orderNote: "Give the order number." } };
  return { event: "ordered", assign: { orderNumber: n, orderNote: "", status: "ordered" } };
});
