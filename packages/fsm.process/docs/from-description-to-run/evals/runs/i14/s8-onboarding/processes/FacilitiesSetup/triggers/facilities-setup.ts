import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const NOT_CONFIRMED = "notConfirmed";

export const PrepareDesk = observe({ watch: ["form:desk"] }, (d) => {
  const r = d.get("form:desk") as Request | undefined;
  if (r?.status === "declined") return { event: "notDone", assign: { facilitiesStatus: NOT_CONFIRMED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  const desk = String(v.deskNumber ?? "").trim();
  if (!desk || v.badge !== true) return { event: "unclear", assign: { note: "Confirm with the desk number once the badge is ready." } };
  return { event: "ready", assign: { deskNumber: desk, facilitiesStatus: "confirmed", note: "" } };
});

export const PublishFacilities = observe({ watch: ["var:published", "var:facilitiesStatus"] }, (d) => {
  if (!d.get("var:published")) return undefined;
  return d.get("var:facilitiesStatus") === "confirmed" ? "confirmed" : "notConfirmed";
});
