import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
const DECLINED = "declined by the manager";
const REJECTED = "rejected by the manager";
const NO_QUESTION = "Check: write the question for the requester."; // handlers/main/manager-review.ts shows this same text
const blank = (s: unknown) => !String(s ?? "").trim();

export const ManagerReview = observe({ watch: ["form:managerReview"] }, (d) => {
  const r = d.get("form:managerReview") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "approve") return "approved";
  if (v.decision === "reject") return { event: "rejected", assign: { status: REJECTED } };
  if (v.decision !== "sendBack") return undefined;
  if (blank(v.question)) return { event: "noQuestion", facts: { reason: NO_QUESTION } };
  return { event: "sendBack", assign: { managerQuestion: v.question } };
});
