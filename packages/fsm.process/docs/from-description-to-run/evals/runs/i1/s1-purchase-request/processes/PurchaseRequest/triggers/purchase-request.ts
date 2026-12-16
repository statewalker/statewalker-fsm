import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type Purchase = { item: string; reason: string; amount: number };

const answered = (r: Request | undefined) => (r?.status === "answered" && r.answer?.value ? r.answer.value : undefined);

export const Fill = observe({ watch: ["form:request"] }, (d) => {
  const v = answered(d.get("form:request") as Request | undefined);
  if (!v) return undefined;
  const request: Purchase = { item: v.item, reason: v.reason, amount: Number(v.amount) };
  return { event: "filled", assign: { request } };
});

export const ManagerReview = observe({ watch: ["form:review"] }, (d) => {
  const v = answered(d.get("form:review") as Request | undefined);
  if (!v) return undefined;
  switch (v.decision) {
    case "approve":
      return { event: "approve", assign: { managerDecision: "approve", question: "" } };
    case "reject":
      return { event: "reject", assign: { managerDecision: "reject", question: "" } };
    case "sendBack": {
      const question = v.question || "Please clarify the request.";
      return { event: "sendBack", assign: { managerDecision: "sendBack", question }, facts: { reason: question } };
    }
    default:
      return undefined; // not a valid decision: keep waiting
  }
});

export const Revise = observe({ watch: ["form:revision"] }, (d) => {
  const v = answered(d.get("form:revision") as Request | undefined);
  if (!v) return undefined;
  const request: Purchase = { item: v.item, reason: v.reason, amount: Number(v.amount) };
  return { event: "revised", assign: { request, answer: v.answer } };
});

export const CheckAmount = observe({ watch: ["var:request"] }, (d) => {
  const r = d.get("var:request") as Purchase | undefined;
  if (!r || typeof r.amount !== "number" || Number.isNaN(r.amount)) return undefined;
  return r.amount > 1000
    ? { event: "needsFinance", assign: { route: "finance" } }
    : { event: "withinLimit", assign: { route: "order" } };
});

export const FinanceReview = observe({ watch: ["form:finance"] }, (d) => {
  const v = answered(d.get("form:finance") as Request | undefined);
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approve", assign: { financeDecision: v } };
  if (v.decision === "reject") return { event: "reject", assign: { financeDecision: v } };
  return undefined;
});

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const v = answered(d.get("form:order") as Request | undefined);
  if (!v?.orderNumber) return undefined;
  return { event: "ordered", assign: { orderNumber: String(v.orderNumber) } };
});
