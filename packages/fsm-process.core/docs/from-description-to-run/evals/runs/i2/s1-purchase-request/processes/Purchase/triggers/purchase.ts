// Purchase triggers: each leaf proposes the event its fact decides.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = {
  status: "open" | "answered" | "declined" | "expired" | "withdrawn";
  answer?: { action: string; value?: Record<string, any>; reason?: string };
};
type PurchaseRequest = { item?: string; reason?: string; amount?: number };

const answered = (r: Request | undefined) =>
  r?.status === "answered" && r.answer?.action === "accept" ? r.answer.value : undefined;

const FINANCE_LIMIT = 1000;
const ROUTE_MANAGER = "manager";
const ROUTE_FINANCE = "finance";

/** The requester submitted (or edited) the request. */
export const Request = observe({ watch: ["form:details"] }, (d) => {
  const v = answered(d.get("form:details") as Request | undefined);
  return v ? { event: "submitted", assign: { request: v } } : undefined;
});

/** The manager's decision picks the event; a send back carries the question to the next visit. */
export const Manager = observe({ watch: ["form:decide"] }, (d) => {
  const v = answered(d.get("form:decide") as Request | undefined);
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const question = String(v.question ?? "");
    return { event: "sendBack", facts: { reason: question }, assign: { managerDecision: v.decision, question } };
  }
  if (v.decision === "reject") return { event: "reject", assign: { managerDecision: v.decision } };
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: v.decision } };
  return undefined;
});

/** Above 1000 euros finance must also approve. */
export const Route = observe({ watch: ["var:request"] }, (d) => {
  const amount = (d.get("var:request") as PurchaseRequest | undefined)?.amount;
  if (typeof amount !== "number") return undefined;
  return amount > FINANCE_LIMIT
    ? { event: "large", assign: { route: ROUTE_FINANCE } }
    : { event: "small", assign: { route: ROUTE_MANAGER } };
});

/** Finance approves or rejects; no send back. */
export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const v = answered(d.get("form:finance") as Request | undefined);
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { financeDecision: v.decision } };
  if (v.decision === "reject") return { event: "reject", assign: { financeDecision: v.decision } };
  return undefined;
});

/** Every approval the amount needs was given: one exit for both paths. */
export const Approved = observe({ watch: ["state:visit"] }, (d) =>
  d.get("state:visit") !== undefined ? "approved" : undefined,
);

/** The buyer recorded the order number. */
export const Order = observe({ watch: ["form:order"] }, (d) => {
  const v = answered(d.get("form:order") as Request | undefined);
  return v?.orderNumber ? { event: "ordered", assign: { orderNumber: String(v.orderNumber) } } : undefined;
});
