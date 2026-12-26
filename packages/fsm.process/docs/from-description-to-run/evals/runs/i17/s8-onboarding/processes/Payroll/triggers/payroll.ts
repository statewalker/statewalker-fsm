// Payroll's triggers.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };

export const Contract = observe({ watch: ["var:contractFile"] }, (d) =>
  String(d.get("var:contractFile") ?? "").trim() ? { event: "attached", assign: { route: "register" } } : { event: "missing", assign: { route: "ask" } },
);

export const AskContract = observe({ watch: ["form:contract"] }, (d) => {
  const r = d.get("form:contract") as Request | undefined;
  if (r?.status === "declined") return { event: "notConfirmed", assign: { status: "declined" } };
  if (r?.status !== "answered") return undefined;
  const file = String(r.answer?.value?.contractFile ?? "").trim();
  if (!file) return { event: "unusable", assign: { note: "Give the signed contract file." } };
  return { event: "received", assign: { contractFile: file, note: "" } };
});

export const Register = observe({ watch: ["form:register"] }, (d) => {
  const r = d.get("form:register") as Request | undefined;
  if (r?.status === "declined" || r?.answer?.value?.decision === "reject") return { event: "notConfirmed", assign: { registered: false, status: "declined" } };
  return r?.status === "answered" ? { event: "registered", assign: { registered: true } } : undefined;
});

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
