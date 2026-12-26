// Facilities' triggers.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };

export const Prepare = observe({ watch: ["form:prepare"] }, (d) => {
  const r = d.get("form:prepare") as Request | undefined;
  if (r?.status === "declined") return { event: "notConfirmed", assign: { status: "declined" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  const desk = String(v.desk ?? "").trim();
  const lacking = [...(v.badge === true ? [] : ["the badge ready"]), ...(desk ? [] : ["the desk number"])];
  if (lacking.length) return { event: "incomplete", assign: { note: `Confirm ${lacking.join(" and ")}.` } };
  return { event: "prepared", assign: { facilitiesResult: { desk, badge: true }, note: "" } };
});

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
