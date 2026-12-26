// PurchaseRequest's triggers: one per leaf, named as the state.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
type Purchase = { item: string; reason: string; amountEur: number };

// The answer as the later steps read it: texts trimmed, since the schema's minLength passes spaces.
const purchase = (v: any): Purchase => ({
  item: String(v?.item ?? "").trim(),
  reason: String(v?.reason ?? "").trim(),
  amountEur: Number(v?.amountEur ?? Number.NaN),
});
// What the request still lacks, as an array: empty when it is usable.
const missing = (p: Purchase): string[] => {
  const lacks: string[] = [];
  if (!p.item) lacks.push("what to buy");
  if (!p.reason) lacks.push("why it is needed");
  if (!(p.amountEur >= 0)) lacks.push("the cost in euros");
  return lacks;
};

// Asked until complete: a blank field reopens the form with a note.
export const FillRequest = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: "requester", note: "" } };
  if (r?.status !== "answered") return undefined;
  const request = purchase(r.answer?.value);
  const lacks = missing(request);
  if (lacks.length) return { event: "incomplete", assign: { note: `Fill in ${lacks.join(", ")}.` } };
  return { event: "submitted", assign: { request, note: "" } };
});

// The manager's three verdicts; a send-back needs its question, which the schema leaves optional.
export const ManagerReview = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: "manager", note: "" } };
  if (r?.status !== "answered") return undefined;
  const managerDecision = r.answer?.value?.decision;
  if (managerDecision === "approve") return { event: "approved", assign: { managerDecision, note: "" } };
  if (managerDecision === "reject") return { event: "rejected", assign: { managerDecision, rejectedBy: "manager", note: "" } };
  if (managerDecision !== "sendBack") return undefined; // the form's enum allows no other value
  const managerQuestion = String(r.answer?.value?.question ?? "").trim();
  if (!managerQuestion) return { event: "questionMissing", assign: { note: "Write the question to send the request back with." } };
  return { event: "sendBack", assign: { managerDecision, managerQuestion, note: "" } };
});

// An incomplete edit leaves the earlier request in place, so the form reopens filled in with it.
export const AnswerQuestion = observe({ watch: ["form:edit"] }, (d) => {
  const r = d.get("form:edit") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: "requester", note: "" } };
  if (r?.status !== "answered") return undefined;
  const request = purchase(r.answer?.value);
  const lacks = missing(request);
  if (lacks.length) return { event: "incomplete", assign: { note: `Fill in ${lacks.join(", ")}.` } };
  return { event: "resubmitted", assign: { request, note: "" } };
});

// Strictly above the threshold needs finance; an amount that cannot be compared does too, never skipping an approval.
export const CheckAmount = observe({ watch: ["var:request", "var:financeThresholdEur"] }, (d) => {
  const amount = Number((d.get("var:request") as Purchase | undefined)?.amountEur);
  const threshold = Number(d.get("var:financeThresholdEur"));
  return amount <= threshold
    ? { event: "financeNotRequired", assign: { route: "order" } }
    : { event: "financeRequired", assign: { route: "finance" } };
});

// An approval: `reject` is an answer, a decline the form's own status; both end the request.
export const FinanceReview = observe({ watch: ["form:finance"] }, (d) => {
  const r = d.get("form:finance") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: "finance team" } };
  if (r?.status !== "answered") return undefined;
  const financeDecision = r.answer?.value?.decision;
  if (financeDecision === "approve") return { event: "approved", assign: { financeDecision } };
  if (financeDecision === "reject") return { event: "rejected", assign: { financeDecision, rejectedBy: "finance team" } };
  return undefined;
});

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { rejectedBy: "requester", note: "" } };
  if (r?.status !== "answered") return undefined;
  const orderNumber = String(r.answer?.value?.orderNumber ?? "").trim();
  if (!orderNumber) return { event: "numberMissing", assign: { note: "Give the number of the order." } };
  return { event: "ordered", assign: { orderNumber, note: "" } };
});

// Every rejection and decline leaves through here, the role that ended the request recorded.
export const Rejected = observe({ watch: ["var:rejectedBy"] }, (d) => (d.get("var:rejectedBy") ? "rejected" : undefined));
