import { observe } from "@statewalker/fsm.process/triggers";
type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const ContractCheck = observe({ watch: ["var:contractFile"] }, (d) =>
  String(d.get("var:contractFile") ?? "").trim()
    ? { event: "attached", assign: { contractRoute: "attached" } }
    : { event: "missing", assign: { contractRoute: "asked" } },
);

export const AskContract = observe({ watch: ["form:contract"] }, (d) => {
  const r = d.get("form:contract") as Request | undefined;
  if (r?.status === "declined") return "declined";
  return r?.status === "answered" ? { event: "given", assign: { contractFile: String(r.answer?.value?.contractFile).trim() } } : undefined;
});

export const Register = observe({ watch: ["form:register"] }, (d) => {
  const r = d.get("form:register") as Request | undefined;
  if (r?.status === "declined") return "declined";
  if (r?.status !== "answered") return undefined;
  return r.answer?.value?.decision === "approve" ? { event: "registered", assign: { registered: true } } : "declined";
});

export const PublishPayroll = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
