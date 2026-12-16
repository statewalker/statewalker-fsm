// Triggers of ItSetup.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
type D = { get(key: string): unknown; reached(t: number): boolean };

const NOTE = "IT: give the laptop's asset tag to confirm.";
const OTHER: Record<string, string> = { mac: "linux", linux: "mac" };
const DECISION = { other: "other", wait: "wait", declined: "declined" };

export const ItOrder = observe({ watch: ["form:itOrder"] }, (d) => {
  const r = d.get("form:itOrder") as Request | undefined;
  if (r?.status === "declined") return "declined";
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "outOfStock") return { event: "outOfStock", assign: { note: "" } };
  const tag = String(v.assetTag ?? "").trim();
  return tag ? { event: "ready", assign: { assetTag: tag, note: "" } } : { event: "noTag", assign: { note: NOTE } };
});

export const StockChoice = observe({ watch: ["form:stockChoice", "var:laptop"] }, (d) => {
  const r = d.get("form:stockChoice") as Request | undefined;
  if (r?.status === "declined") return { event: "wait", assign: { stockDecision: DECISION.declined } };
  if (r?.status !== "answered") return undefined;
  if (r.answer?.value?.choice === "other")
    return { event: "other", assign: { laptop: OTHER[d.get("var:laptop") as string], stockDecision: DECISION.other } };
  return { event: "wait", assign: { stockDecision: DECISION.wait } };
});

export const AwaitRestock = observe({ watch: ["clock", "state:enteredAt", "var:workingDayMs"] }, (d: D) =>
  d.reached((d.get("state:enteredAt") as number) + ((d.get("var:workingDayMs") as number | undefined) ?? 86400000)) ? "retry" : undefined,
);

export const PublishIt = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
