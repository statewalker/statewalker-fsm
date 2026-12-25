import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };
const DAY = 86400000;
const NOT_CONFIRMED = "notConfirmed";

function nextWorkingDay(t: number, dayMs: number): number {
  if (dayMs !== DAY) return t + dayMs;
  let x = t + DAY;
  while ([0, 6].includes(new Date(x).getUTCDay())) x += DAY;
  return x;
}

export const OrderLaptop = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "notDone", assign: { itStatus: NOT_CONFIRMED } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "outOfStock") return { event: "outOfStock", assign: { note: "" } };
  const tag = String(v.assetTag ?? "").trim();
  if (!tag || v.email !== true || v.chat !== true || v.codeHosting !== true)
    return { event: "unclear", assign: { note: "Confirm with the laptop's asset tag, and create all three accounts (email, chat, code hosting) first." } };
  return { event: "ordered", assign: { assetTag: tag, itStatus: "confirmed", note: "" } };
});

export const PickLaptop = observe({ watch: ["form:pick", "var:laptop"] }, (d) => {
  const r = d.get("form:pick") as Request | undefined;
  if (r?.status === "declined") return { event: "notDone", assign: { itStatus: NOT_CONFIRMED } };
  const choice = r?.answer?.value?.choice;
  if (choice === "otherModel") return { event: "otherModel", assign: { laptop: d.get("var:laptop") === "mac" ? "linux" : "mac" } };
  return choice === "wait" ? "wait" : undefined;
});

export const WaitDay = observe({ watch: ["clock", "state:enteredAt", "var:workingDayMs"] }, (d) =>
  d.reached(nextWorkingDay(d.get("state:enteredAt") as number, d.get("var:workingDayMs") as number)) ? "nextDay" : undefined,
);

export const PublishIt = observe({ watch: ["var:published", "var:itStatus"] }, (d) => {
  if (!d.get("var:published")) return undefined;
  return d.get("var:itStatus") === "confirmed" ? "confirmed" : "notConfirmed";
});
