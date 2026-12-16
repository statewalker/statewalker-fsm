// The Facilities process's triggers: the badge and desk form, then the confirmation.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const Prepare = observe({ watch: ["form:facilities"] }, (d) => {
  const r = d.get("form:facilities") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "declined:facilities" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "prepared", assign: { facilities: v } } : undefined;
});

export const Confirm = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
