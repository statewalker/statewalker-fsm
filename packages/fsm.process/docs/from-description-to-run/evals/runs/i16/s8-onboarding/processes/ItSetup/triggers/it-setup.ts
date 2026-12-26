// ItSetup's triggers.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
const OTHER: Record<string, string> = { mac: "linux", linux: "mac" };
const ACCOUNTS: Array<[string, string]> = [["assetTag", "the asset tag"], ["emailAccount", "the email account"], ["chatAccount", "the chat account"], ["codeAccount", "the code hosting account"]];

export const Order = observe({ watch: ["form:itOrder"] }, (d) => {
  const r = d.get("form:itOrder") as Request | undefined;
  if (r?.status === "declined") return { event: "itDeclined", assign: { status: "declined: it" } };
  const v = r?.answer?.value;
  if (!v) return undefined;
  if (v.decision === "outOfStock") return { event: "outOfStock", assign: { note: "" } };
  const missing = ACCOUNTS.filter(([k]) => !String(v[k] ?? "").trim()).map(([, label]) => label);
  if (missing.length) {
    const note = `Confirm with ${missing.join(", ")}.`;
    return { event: "incomplete", facts: { reason: note }, assign: { note } };
  }
  const itConfirmation = {
    assetTag: String(v.assetTag).trim(),
    accounts: { email: String(v.emailAccount).trim(), chat: String(v.chatAccount).trim(), codeHosting: String(v.codeAccount).trim() },
  };
  return { event: "ordered", assign: { itConfirmation, note: "" } };
});

export const AskManager = observe({ watch: ["form:stock", "var:laptop"] }, (d) => {
  const r = d.get("form:stock") as Request | undefined;
  if (r?.status === "declined") return { event: "managerDeclined", assign: { status: "declined: laptop choice" } };
  const choice = r?.answer?.value?.choice;
  if (!choice) return undefined;
  if (choice === "otherModel") return { event: "otherModel", assign: { laptop: OTHER[String(d.get("var:laptop"))] ?? "mac" } };
  return "wait";
});

export const Retry = observe({ watch: ["clock", "state:enteredAt", "var:workingDayMs"] }, (d) =>
  d.reached(Number(d.get("state:enteredAt")) + Number(d.get("var:workingDayMs"))) ? "nextDay" : undefined);

export const RecordIt = observe({ watch: ["var:recordedAs"] }, (d) => (d.get("var:recordedAs") ? "recorded" : undefined));
