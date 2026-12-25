import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const Request = observe({ watch: ["form:request"] }, (d) => {
  const r = d.get("form:request") as Request | undefined;
  if (r?.status === "declined")
    return { event: "withdrawn", assign: { status: "withdrawn", rejectedBy: "requester" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  return {
    event: "submitted",
    assign: { request: { item: v.item, reason: v.reason, amountEur: Number(v.amountEur) } },
  };
});

export const Manager = observe({ watch: ["form:managerReview"] }, (d) => {
  const r = d.get("form:managerReview") as Request | undefined;
  if (r?.status === "declined")
    return {
      event: "rejected",
      assign: { managerDecision: "declined", status: "rejected", rejectedBy: "manager", managerNote: "" },
    };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const question = typeof v.question === "string" ? v.question.trim() : "";
  if (v.decision === "sendBack" && !question)
    return {
      event: "unclear",
      assign: { managerNote: "To send the request back, write the question the requester should answer." },
    };
  if (v.decision === "sendBack")
    return {
      event: "sendBack",
      facts: { reason: question },
      assign: { managerDecision: "sendBack", question, managerNote: "" },
    };
  if (v.decision === "approve")
    return { event: "approve", assign: { managerDecision: "approve", question: "", managerNote: "" } };
  return {
    event: "rejected",
    assign: { managerDecision: "reject", status: "rejected", rejectedBy: "manager", question: "", managerNote: "" },
  };
});

export const Amount = observe({ watch: ["var:request"] }, (d) => {
  const amount = Number((d.get("var:request") as { amountEur?: number } | undefined)?.amountEur);
  if (!Number.isFinite(amount)) return undefined;
  return amount > 1000
    ? { event: "above1000", assign: { route: "finance" } }
    : { event: "atMost1000", assign: { route: "manager-only" } };
});

export const Finance = observe({ watch: ["form:financeReview"] }, (d) => {
  const r = d.get("form:financeReview") as Request | undefined;
  if (r?.status === "declined")
    return { event: "rejected", assign: { financeDecision: "declined", status: "rejected", rejectedBy: "finance" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "approve", assign: { financeDecision: "approve" } }
    : { event: "rejected", assign: { financeDecision: "reject", status: "rejected", rejectedBy: "finance" } };
});

export const Approved = observe({ watch: ["state:visit"] }, () => "approved");

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined")
    return { event: "withdrawn", assign: { status: "notOrdered", rejectedBy: "purchaser", orderNote: "" } };
  if (r?.status !== "answered") return undefined;
  const n = String(r.answer?.value?.orderNumber ?? "").trim();
  if (!n) return { event: "blank", assign: { orderNote: "The order number was blank: record the order number the order received." } };
  return { event: "ordered", assign: { orderNumber: n, status: "ordered", orderNote: "" } };
});

export const Abandoned = observe({ watch: ["state:visit"] }, () => "rejected");
