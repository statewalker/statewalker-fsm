// The Payroll process's triggers: is the signed contract attached, People Ops' answer when not,
// the registration, the confirmation.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const ContractCheck = observe({ watch: ["var:contractFile"] }, (d) => {
  const file = String(d.get("var:contractFile") ?? "").trim();
  return file ? { event: "given", assign: { route: "given" } } : { event: "missing", assign: { route: "missing" } };
});

export const AskContract = observe({ watch: ["form:contract"] }, (d) => {
  const r = d.get("form:contract") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "declined:contract" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "attached", assign: { contractFile: v.contractFile } } : undefined;
});

export const Register = observe({ watch: ["form:register"] }, (d) => {
  const r = d.get("form:register") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "declined:register" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "registered", assign: { payrollRef: v.payrollRef } } : undefined;
});

export const Confirm = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
