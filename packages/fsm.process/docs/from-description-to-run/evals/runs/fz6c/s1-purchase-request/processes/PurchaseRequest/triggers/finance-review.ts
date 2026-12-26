import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
const DECLINED = "declined by the finance team";
const REJECTED = "rejected by the finance team";

export const FinanceReview = observe({ watch: ["form:financeReview"] }, (d) => {
  const r = d.get("form:financeReview") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return "approved";
  return v.decision === "reject" ? { event: "rejected", assign: { status: REJECTED } } : undefined;
});
