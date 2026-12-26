// PurchaseRequest's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any; reason?: string } };

// The roles a rejection or a declined form is recorded under.
const REQUESTER = "requester";
const MANAGER = "manager";
const FINANCE = "finance team";
const ORDERER = "orderer";
// Kept when the manager sends back without writing a question: the requester still sees what is expected.
const NO_QUESTION = "The manager wrote no question: check the item, the reason and the amount.";

export const FillIn = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: REQUESTER } };
  if (r?.status !== "answered") return undefined;
  return { event: "filledIn", assign: { request: r.answer?.value } };
});

// Declining to review counts as a rejection, so an earlier round's sendBack does not stay as the decision.
export const ManagerReview = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { managerDecision: "reject", rejectedBy: MANAGER } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack")
    return {
      event: "sendBack",
      assign: { managerDecision: v.decision, managerQuestion: String(v.question ?? "").trim() || NO_QUESTION },
    };
  if (v.decision === "approve") return { event: "approved", assign: { managerDecision: v.decision } };
  return { event: "rejected", assign: { managerDecision: v.decision, rejectedBy: MANAGER } };
});

export const AnswerQuestion = observe({ watch: ["form:edit"] }, (d) => {
  const r = d.get("form:edit") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: REQUESTER } };
  if (r?.status !== "answered") return undefined;
  return { event: "edited", assign: { request: r.answer?.value } };
});

// Exactly the limit is within it: finance reviews only what is above.
export const CheckAmount = observe({ watch: ["var:request", "var:financeThreshold"] }, (d) => {
  const amount = Number((d.get("var:request") as { amount?: unknown } | undefined)?.amount);
  const limit = Number(d.get("var:financeThreshold"));
  return amount > limit
    ? { event: "aboveLimit", assign: { route: "aboveLimit" } }
    : { event: "withinLimit", assign: { route: "withinLimit" } };
});

export const FinanceReview = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined")
    return { event: "declined", assign: { financeDecision: "reject", rejectedBy: FINANCE } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "approve") return { event: "approved", assign: { financeDecision: v.decision } };
  return { event: "rejected", assign: { financeDecision: v.decision, rejectedBy: FINANCE } };
});

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: ORDERER } };
  if (r?.status !== "answered") return undefined;
  return { event: "ordered", assign: { orderNumber: String(r.answer?.value?.orderNumber ?? "").trim() } };
});

// Every rejection and declined form meets here, already naming its role.
export const Rejected = observe({ watch: ["var:rejectedBy"] }, (d) =>
  d.get("var:rejectedBy") ? "rejected" : undefined,
);
