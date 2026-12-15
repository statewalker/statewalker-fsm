import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const Propose = observe({ watch: ["form:abstract"] }, (d) => {
  const r = d.get("form:abstract") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered"
    ? { event: "submitted", assign: { proposal: r.answer?.value } }
    : undefined;
});
export const Chair = observe({ watch: ["form:review"] }, (d) => {
  const r = d.get("form:review") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "sendBack")
    return { event: "sendBack", facts: { reason: v.question }, assign: { question: v.question } };
  return {
    event: v.decision === "accept" ? "accept" : "decline",
    assign: { chairDecision: v.decision },
  };
});
export const Length = observe({ watch: ["var:proposal"] }, (d) => {
  const minutes = (d.get("var:proposal") as { minutes?: number } | undefined)?.minutes;
  if (minutes === undefined) return undefined;
  return minutes > 30
    ? { event: "long", assign: { route: "committee" } }
    : { event: "short", assign: { route: "chair" } };
});
export const Committee = observe({ watch: ["form:committee"] }, (d) => {
  const r = d.get("form:committee") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  const v = r?.answer?.value;
  return v
    ? {
        event: v.decision === "approve" ? "accept" : "decline",
        assign: { committeeDecision: v.decision },
      }
    : undefined;
});
export const Accepted = observe({ watch: ["state:visit"] }, () => "accepted");
export const Schedule = observe({ watch: ["form:slot"] }, (d) => {
  const r = d.get("form:slot") as Request | undefined;
  if (r?.status === "declined") return "cancelled";
  return r?.status === "answered"
    ? { event: "scheduled", assign: { slot: r.answer?.value?.slot } }
    : undefined;
});
