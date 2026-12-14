// Purchase triggers: each reads its state's form (or data) and proposes the event it decides.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const MISSING_QUESTION = "Sending back needs a question for the requester.";
const LIMIT_EUR = 1000;
const ROUTE_FINANCE = "finance";
const ROUTE_MANAGER = "manager";

/** The requester's answer is the request; a declined form cancels it. */
export const Request = observe({ watch: ["form:details"] }, (d) => {
  const r = d.get("form:details") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered" ? { event: "submitted", assign: { request: r.answer?.value } } : undefined;
});

/** The manager's decision picks the event; a send-back carries its question to the requester. */
export const Manager = observe({ watch: ["form:decide"] }, (d) => {
  const r = d.get("form:decide") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const q = typeof v.question === "string" ? v.question.trim() : "";
    if (!q) return { event: "unusable", facts: { reason: MISSING_QUESTION } };
    return { event: "sendBack", facts: { reason: q }, assign: { question: q, managerDecision: v.decision } };
  }
  if (v.decision === "reject") return { event: "reject", assign: { managerDecision: v.decision } };
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: v.decision } };
  return undefined;
});

/** Finance approves only above 1000 EUR. */
export const Route = observe({ watch: ["var:request"] }, (d) => {
  const amount = Number((d.get("var:request") as { amount?: number } | undefined)?.amount);
  if (Number.isNaN(amount)) return undefined;
  return amount > LIMIT_EUR ? { event: "large", assign: { route: ROUTE_FINANCE } } : { event: "small", assign: { route: ROUTE_MANAGER } };
});

/** Finance's approval decides; a declined form cancels. */
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const decision = r?.status === "answered" ? r.answer?.value?.decision : undefined;
  if (decision === "approve") return { event: "approve", assign: { financeDecision: decision } };
  if (decision === "reject") return { event: "reject", assign: { financeDecision: decision } };
  return undefined;
});

/** Both approval chains leave through one event. */
export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

/** The orderer records the order number; a declined form cancels. */
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const n = r?.status === "answered" ? r.answer?.value?.orderNumber : undefined;
  return n ? { event: "ordered", assign: { orderNumber: n } } : undefined;
});
