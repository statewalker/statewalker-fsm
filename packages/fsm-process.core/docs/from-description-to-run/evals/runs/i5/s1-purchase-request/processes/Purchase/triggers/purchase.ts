import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const MANAGER = "manager";
const FINANCE = "finance";
const DECLINED = "declined";
const NO_QUESTION = "The manager sent the request back without a question: please review it.";
const LIMIT_EUR = 1000;

export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return "withdrawn";
  return r?.status === "answered"
    ? { event: "submitted", assign: { request: r.answer?.value } }
    : undefined;
});

export const Manager = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return { event: "reject", assign: { managerDecision: DECLINED, rejectedBy: MANAGER } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sendBack") {
    const q = (v.question as string | undefined)?.trim() || NO_QUESTION;
    return { event: "sendBack", facts: { reason: q }, assign: { question: q, managerDecision: v.decision } };
  }
  if (v.decision === "approve") return { event: "approve", assign: { managerDecision: v.decision } };
  return { event: "reject", assign: { managerDecision: v.decision, rejectedBy: MANAGER } };
});

export const Threshold = observe({ watch: ["var:request"] }, (d) => {
  const amount = Number((d.get("var:request") as { amountEur?: number } | undefined)?.amountEur);
  if (!Number.isFinite(amount)) return undefined;
  return amount > LIMIT_EUR
    ? { event: "large", assign: { route: FINANCE } }
    : { event: "small", assign: { route: MANAGER } };
});

export const Finance = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "reject", assign: { financeDecision: DECLINED, rejectedBy: FINANCE } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: v.decision } }
    : { event: "reject", assign: { financeDecision: v.decision, rejectedBy: FINANCE } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered"
    ? { event: "ordered", assign: { orderNumber: r.answer?.value?.orderNumber } }
    : undefined;
});
