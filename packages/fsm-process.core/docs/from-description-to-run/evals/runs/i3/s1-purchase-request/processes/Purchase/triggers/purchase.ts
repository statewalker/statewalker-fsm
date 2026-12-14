// Purchase triggers: each reads its state's form (or data) and proposes one event.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = {
  status: "open" | "answered" | "declined" | "expired" | "withdrawn";
  answer?: { action: string; value?: any; reason?: string };
};
const LARGE_ABOVE_EUR = 1000; // source: "When the amount is above 1000 euros"
const ROUTE_FINANCE = "finance";
const ROUTE_MANAGER = "manager";

/** The requester's (re)submitted request, or a decline. */
export const Request = observe({ watch: ["form:details"] }, (d) => {
  const r = d.get("form:details") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  return { event: "submitted", assign: { request: { item: v.item, reason: v.reason, amountEur: Number(v.amountEur) } } };
});

/** The manager's decision: approve, reject, or send back with a question. */
export const Manager = observe({ watch: ["form:decide"] }, (d) => {
  const r = d.get("form:decide") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const question = String(v.question ?? "").trim() || "Please clarify the request.";
    return { event: "sendBack", facts: { reason: question }, assign: { managerDecision: v.decision, question } };
  }
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: v.decision } };
  return { event: "rejected", assign: { managerDecision: v.decision } };
});

/** Above 1000 euros finance must approve too. */
export const Route = observe({ watch: ["var:request"] }, (d) => {
  const amount = (d.get("var:request") as { amountEur?: number } | undefined)?.amountEur;
  if (typeof amount !== "number" || Number.isNaN(amount)) return undefined;
  return amount > LARGE_ABOVE_EUR
    ? { event: "large", assign: { route: ROUTE_FINANCE } }
    : { event: "small", assign: { route: ROUTE_MANAGER } };
});

/** Finance approves or rejects (no send back). */
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const decision = r?.status === "answered" ? r.answer?.value?.decision : undefined;
  if (decision === "approve") return { event: "approve", assign: { financeDecision: decision } };
  if (decision === "reject") return { event: "rejected", assign: { financeDecision: decision } };
  return undefined;
});

/** One exit for both approval paths. */
export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

/** The order number is recorded. */
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const n = r?.status === "answered" ? String(r.answer?.value?.orderNumber ?? "").trim() : "";
  return n ? { event: "ordered", assign: { orderNumber: n } } : undefined;
});
