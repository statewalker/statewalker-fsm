import { observe } from "@statewalker/fsm.process/triggers";
type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const Desk = observe({ watch: ["form:desk"] }, (d) => {
  const r = d.get("form:desk") as Request | undefined;
  if (r?.status === "declined") return "declined";
  if (r?.status !== "answered") return undefined;
  const desk = String(r.answer?.value?.deskNumber ?? "").trim();
  return desk
    ? { event: "ready", assign: { deskNumber: desk, note: "" } }
    : { event: "incomplete", assign: { note: "The desk number is blank: give the desk number." } };
});

export const PublishFacilities = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
