import { observe } from "@statewalker/fsm.process/triggers";
type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const DAY = 86400000;
// The next working day (Monday to Friday), 08:00 UTC, after `t`.
function nextWorkingDay(t: number): number {
  let day = Math.floor(t / DAY) * DAY;
  do {
    day += DAY;
  } while ([0, 6].includes(new Date(day).getUTCDay()));
  return day + 8 * 3600000;
}
function missingParts(v: Record<string, any>): string[] {
  const out: string[] = [];
  if (!String(v.assetTag ?? "").trim()) out.push("the asset tag");
  if (v.emailCreated !== true) out.push("the email account");
  if (v.chatCreated !== true) out.push("the chat account");
  if (v.codeHostingCreated !== true) out.push("the code-hosting account");
  return out;
}

export const Setup = observe({ watch: ["form:setup"] }, (d) => {
  const r = d.get("form:setup") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { itAnswer: "declined" } };
  if (r?.status !== "answered") return undefined;
  const v = r.answer?.value ?? {};
  if (v.decision === "outOfStock") return { event: "outOfStock", assign: { itAnswer: "outOfStock", note: "" } };
  const missing = missingParts(v);
  if (missing.length)
    return { event: "incomplete", assign: { itAnswer: "incomplete", note: `Ready needs ${missing.join(", ")}.` } };
  return { event: "ready", assign: { itAnswer: "ready", assetTag: String(v.assetTag).trim(), note: "" } };
});

export const StockChoice = observe({ watch: ["form:stock", "var:laptop"] }, (d) => {
  const r = d.get("form:stock") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { stockAnswer: "declined" } };
  if (r?.status !== "answered") return undefined;
  if (r.answer?.value?.choice === "switchModel")
    return { event: "switchModel", assign: { stockAnswer: "switchModel", laptop: d.get("var:laptop") === "mac" ? "linux" : "mac" } };
  return { event: "wait", assign: { stockAnswer: "wait" } };
});

export const WaitNextDay = observe({ watch: ["clock", "state:enteredAt", "var:dayMs"] }, (d) => {
  const entered = d.get("state:enteredAt") as number;
  const dayMs = d.get("var:dayMs");
  const at = typeof dayMs === "number" ? entered + dayMs : nextWorkingDay(entered);
  return d.reached(at) ? "nextDay" : undefined;
});

export const PublishIt = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
