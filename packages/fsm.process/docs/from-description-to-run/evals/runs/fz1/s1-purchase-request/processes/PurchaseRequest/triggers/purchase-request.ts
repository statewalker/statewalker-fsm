// PurchaseRequest's triggers: one per leaf, named as the state.
// The chart has no "ask again" event, so text of spaces (which passes the schema's minLength) and an
// edit that changes nothing go on to the manager with a reason, shown on the review form: the manager
// can send the request back.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };
type Purchase = { item: string; why: string; amountEuros: number };

// `status`: who rejected or declined, one value per cause.
const REQUESTER_DECLINED = "declined by the requester";
const MANAGER_REJECTED = "rejected by the manager";
const MANAGER_DECLINED = "declined by the manager";
const FINANCE_REJECTED = "rejected by finance";
const FINANCE_DECLINED = "declined by finance";
const ORDERER_DECLINED = "declined by the orderer";

const NO_QUESTION = "The manager sent the request back without writing a question: make it clearer.";

const purchase = (v: any): Purchase => ({
  item: String(v?.item ?? "").trim(),
  why: String(v?.why ?? "").trim(),
  amountEuros: Number(v?.amountEuros),
});

/** What the manager should know about the submitted request; empty when it is complete. */
const problems = (r: Purchase, before?: Purchase): string[] => {
  const found: string[] = [];
  if (!r.item) found.push("the request does not say what to buy");
  if (!r.why) found.push("the request does not say why");
  if (before && r.item === before.item && r.why === before.why && r.amountEuros === before.amountEuros)
    found.push("the requester did not change the request");
  return found;
};
const noted = (found: string[]) => (found.length ? { facts: { reason: `Check: ${found.join("; ")}.` } } : {});

export const FillInRequest = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: REQUESTER_DECLINED } };
  if (r?.status !== "answered") return undefined;
  const request = purchase(r.answer?.value);
  return { event: "submitted", assign: { request, amountEuros: request.amountEuros }, ...noted(problems(request)) };
});

// The question travels in managerQuestion, never as a reason: a reason would come back to the manager too.
export const ManagerReview = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: MANAGER_DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "sentBack")
    return {
      event: "sendBack",
      assign: { managerDecision: v.decision, managerQuestion: String(v.question ?? "").trim() || NO_QUESTION },
    };
  if (v.decision === "approved") return { event: "approved", assign: { managerDecision: v.decision, managerQuestion: "" } };
  return { event: "rejected", assign: { managerDecision: v.decision, managerQuestion: "", status: MANAGER_REJECTED } };
});

export const AnswerQuestion = observe({ watch: ["form:edit", "var:request"] }, (d) => {
  const r = d.get("form:edit") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: REQUESTER_DECLINED } };
  if (r?.status !== "answered") return undefined;
  const request = purchase(r.answer?.value);
  const before = d.get("var:request") as Purchase | undefined;
  return { event: "answered", assign: { request, amountEuros: request.amountEuros }, ...noted(problems(request, before)) };
});

// "Above" is strict: exactly the threshold needs no finance. Anything not known to be within it goes to finance.
export const CheckAmount = observe({ watch: ["var:amountEuros", "var:financeThresholdEuros"] }, (d) => {
  const within = Number(d.get("var:amountEuros")) <= Number(d.get("var:financeThresholdEuros"));
  return within ? { event: "withinLimit", assign: { route: "order" } } : { event: "aboveLimit", assign: { route: "finance" } };
});

export const FinanceReview = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: FINANCE_DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approved", assign: { financeDecision: "approved" } }
    : { event: "rejected", assign: { financeDecision: "rejected", status: FINANCE_REJECTED } };
});

export const OrderRequest = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: ORDERER_DECLINED } };
  if (r?.status !== "answered") return undefined;
  const orderNumber = String(r.answer?.value?.orderNumber ?? "").trim();
  // Never "ordered" without a number, nor "declined" for an order that was placed: the step fails visibly.
  if (!orderNumber) throw new Error("The order number is blank.");
  return { event: "ordered", assign: { orderNumber } };
});

export const Rejected = observe({ watch: ["var:status"] }, (d) => (d.get("var:status") ? "rejected" : undefined));
