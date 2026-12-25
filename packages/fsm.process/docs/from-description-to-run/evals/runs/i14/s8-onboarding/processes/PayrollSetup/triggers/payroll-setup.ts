import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const NOT_CONFIRMED = "notConfirmed";

export const HasContract = observe({ watch: ["var:contractFile"] }, (d) =>
  String(d.get("var:contractFile") ?? "").trim() ? { event: "attached", assign: { route: "register" } } : { event: "missing", assign: { route: "ask" } },
);

export const AskContract = observe({ watch: ["form:contract"] }, (d) => {
  const r = d.get("form:contract") as Request | undefined;
  if (r?.status === "declined") return { event: "notDone", assign: { payrollStatus: NOT_CONFIRMED } };
  if (r?.status !== "answered") return undefined;
  const file = String(r.answer?.value?.contractFile ?? "").trim();
  if (!file) return { event: "unclear", assign: { note: "Give the signed contract file's name." } };
  return { event: "attached", assign: { contractFile: file, note: "" } };
});

export const RegisterContract = observe({ watch: ["form:register"] }, (d) => {
  const r = d.get("form:register") as Request | undefined;
  if (r?.status === "declined") return { event: "notDone", assign: { payrollStatus: NOT_CONFIRMED } };
  const decision = r?.answer?.value?.decision;
  if (!decision) return undefined;
  return decision === "approve" ? { event: "registered", assign: { payrollStatus: "confirmed" } } : { event: "notDone", assign: { payrollStatus: NOT_CONFIRMED } };
});

export const PublishPayroll = observe({ watch: ["var:published", "var:payrollStatus"] }, (d) => {
  if (!d.get("var:published")) return undefined;
  return d.get("var:payrollStatus") === "confirmed" ? "confirmed" : "notConfirmed";
});
