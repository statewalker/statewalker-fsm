import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const NOTE = "You chose to send the request back: write the question for the requester.";

// The requester fills in (or, after a send-back, edits) the request; a decline withdraws it.
export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: "withdrawn" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  return { event: "submitted", assign: { request: { item: v.item, reason: v.reason, amount: Number(v.amount) } } };
});

// The manager approves, rejects or sends back with a question; a send-back without one is asked again.
export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { managerDecision: "declined", status: "rejected", rejectedBy: "manager", note: "" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const q = String(v.question ?? "").trim();
    if (!q) return { event: "unclear", assign: { note: NOTE } };
    return { event: "sendBack", facts: { reason: q }, assign: { managerDecision: "sendBack", question: q, note: "" } };
  }
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: "approve", question: "", note: "" } };
  return { event: "rejected", assign: { managerDecision: "reject", status: "rejected", rejectedBy: "manager", note: "" } };
});

// Finance must also approve above 1000 euros.
export const Amount = observe({ watch: ["var:request"] }, (d) => {
  const amount = Number((d.get("var:request") as { amount?: unknown } | undefined)?.amount);
  if (!Number.isFinite(amount)) return undefined;
  return amount > 1000 ? { event: "above", assign: { route: "finance" } } : { event: "within", assign: { route: "manager" } };
});

// Finance approves or rejects; a declined form rejects.
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { financeDecision: "declined", status: "rejected", rejectedBy: "finance" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: "approve" } }
    : { event: "rejected", assign: { financeDecision: "reject", status: "rejected", rejectedBy: "finance" } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

// The purchaser records the order number; a declined form means it was not ordered.
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: "notOrdered" } };
  if (r?.status !== "answered") return undefined;
  return { event: "ordered", assign: { orderNumber: String(r.answer?.value?.orderNumber ?? "").trim(), status: "ordered" } };
});
