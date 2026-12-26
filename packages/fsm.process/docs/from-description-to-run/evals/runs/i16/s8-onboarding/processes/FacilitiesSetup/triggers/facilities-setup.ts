// FacilitiesSetup's triggers.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };

export const Prepare = observe({ watch: ["form:facilities"] }, (d) => {
  const r = d.get("form:facilities") as Request | undefined;
  if (r?.status === "declined") return { event: "facilitiesDeclined", assign: { status: "declined: facilities" } };
  if (r?.status !== "answered") return undefined;
  const deskNumber = String(r.answer?.value?.deskNumber ?? "").trim();
  if (!deskNumber) {
    const note = "Give the desk number.";
    return { event: "incomplete", facts: { reason: note }, assign: { note } };
  }
  return { event: "prepared", assign: { deskNumber, note: "" } };
});

export const RecordDesk = observe({ watch: ["var:recordedAs"] }, (d) => (d.get("var:recordedAs") ? "recorded" : undefined));
