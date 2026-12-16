// Triggers of PayrollSetup.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

const ROUTE = { register: "register", ask: "ask" };

export const ContractCheck = observe({ watch: ["var:contract"] }, (d) =>
  String(d.get("var:contract") ?? "").trim() ? { event: "attached", assign: { route: ROUTE.register } } : { event: "missing", assign: { route: ROUTE.ask } },
);

export const AskContract = observe({ watch: ["form:askContract"] }, (d) => {
  const r = d.get("form:askContract") as Request | undefined;
  if (r?.status === "declined") return "declined";
  return r?.status === "answered" ? { event: "provided", assign: { contract: String(r.answer?.value?.contract).trim() } } : undefined;
});

export const Register = observe({ watch: ["form:register"] }, (d) => {
  const r = d.get("form:register") as Request | undefined;
  if (r?.status === "declined") return "declined";
  if (r?.status !== "answered") return undefined;
  return r.answer?.value?.decision === "approve" ? { event: "registered", assign: { registered: true } } : "declined";
});

export const PublishPayroll = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
