// ItSetup's triggers. A child gives its parent only how it ended; its result goes to the shared data.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
const DAY = 86400000;
const OTHER: Record<string, string> = { Mac: "Linux", Linux: "Mac" };
const ACCOUNTS = ["email", "chat", "codeHosting"];

// The next working day after t: Saturdays and Sundays skipped at the default length.
function nextWorkingDay(t: number, wd: number): number {
  if (wd !== DAY) return t + wd;
  let d = t + DAY;
  while ([0, 6].includes(new Date(d).getUTCDay())) d += DAY;
  return d;
}

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "notConfirmed", assign: { status: "declined" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.result === "outOfStock") return { event: "outOfStock", assign: { note: "" } };
  const assetTag = String(v.assetTag ?? "").trim();
  const lacking = [...(assetTag ? [] : ["the asset tag"]), ...ACCOUNTS.filter((a) => v[a] !== true).map((a) => `the ${a} account`)];
  if (lacking.length) return { event: "incomplete", assign: { note: `Confirm ${lacking.join(", ")}.` } };
  return { event: "ready", assign: { itResult: { assetTag, accounts: ACCOUNTS }, note: "" } };
});

export const LaptopChoice = observe({ watch: ["form:laptopChoice", "var:laptop"] }, (d) => {
  const r = d.get("form:laptopChoice") as Request | undefined;
  if (r?.status === "declined") return { event: "notConfirmed", assign: { status: "declined" } };
  const choice = r?.answer?.value?.choice;
  if (choice === "other") return { event: "switched", assign: { laptop: OTHER[String(d.get("var:laptop"))] ?? d.get("var:laptop"), laptopChoice: "other" } };
  if (choice === "wait") return { event: "wait", assign: { laptopChoice: "wait" } };
  return undefined;
});

export const Retry = observe({ watch: ["clock", "state:enteredAt", "var:workingDayMs"] }, (d) =>
  d.reached(nextWorkingDay(d.get("state:enteredAt") as number, Number(d.get("var:workingDayMs")))) ? "retry" : undefined,
);

export const Publish = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
