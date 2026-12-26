// PayrollSetup's triggers.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };

export const Contract = observe({ watch: ["var:contractFile"] }, (d) =>
  String(d.get("var:contractFile") ?? "").trim() ? { event: "attached", assign: { route: "register" } } : { event: "missing", assign: { route: "ask" } });

export const AskContract = observe({ watch: ["form:contract"] }, (d) => {
  const r = d.get("form:contract") as Request | undefined;
  if (r?.status === "declined") return { event: "contractDeclined", assign: { status: "declined: contract file" } };
  if (r?.status !== "answered") return undefined;
  const contractFile = String(r.answer?.value?.contractFile ?? "").trim();
  if (!contractFile) {
    const note = "Give the signed contract file.";
    return { event: "incomplete", facts: { reason: note }, assign: { note } };
  }
  return { event: "provided", assign: { contractFile, note: "" } };
});

export const Register = observe({ watch: ["form:register"] }, (d) => {
  const r = d.get("form:register") as Request | undefined;
  if (r?.status === "declined") return { event: "payrollDeclined", assign: { status: "declined: payroll" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  return v.decision === "approve"
    ? { event: "registered", assign: { payrollDecision: "approve" } }
    : { event: "payrollDeclined", assign: { payrollDecision: "reject", status: "declined: payroll" } };
});

export const RecordPayroll = observe({ watch: ["var:recordedAs"] }, (d) => (d.get("var:recordedAs") ? "recorded" : undefined));
