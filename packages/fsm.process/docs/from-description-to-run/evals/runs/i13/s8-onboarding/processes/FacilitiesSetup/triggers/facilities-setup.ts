// Triggers of FacilitiesSetup.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const BadgeDesk = observe({ watch: ["form:badgeDesk"] }, (d) => {
  const r = d.get("form:badgeDesk") as Request | undefined;
  if (r?.status === "declined") return "declined";
  return r?.status === "answered" ? { event: "ready", assign: { deskNumber: String(r.answer?.value?.deskNumber).trim() } } : undefined;
});

export const PublishFacilities = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
