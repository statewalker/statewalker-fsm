// The It process's triggers: IT's order (with its asset tag), the manager's choice when the laptop is
// out of stock, the wait of one working day, the accounts, and the confirmation in the shared data.
import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { action: string; value?: any; reason?: string } };

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "declined:order" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (v.decision === "outOfStock") return { event: "outOfStock", assign: { orderNote: "" } };
  const tag = String(v.assetTag ?? "").trim();
  if (!tag) return { event: "incomplete", assign: { orderNote: "Ordered, but no asset tag was given: give the laptop's asset tag." } };
  return { event: "ordered", assign: { assetTag: tag, orderNote: "" } };
});

export const AskManager = observe({ watch: ["form:laptop", "var:laptop"] }, (d) => {
  const r = d.get("form:laptop") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "declined:laptop" } };
  const choice = r?.status === "answered" ? r.answer?.value?.choice : undefined;
  if (choice === "otherModel") {
    const other = d.get("var:laptop") === "mac" ? "linux" : "mac";
    return { event: "otherModel", assign: { laptop: other, managerChoice: "otherModel" } };
  }
  if (choice === "wait") return { event: "wait", assign: { managerChoice: "wait" } };
  return undefined;
});

export const Wait = observe({ watch: ["clock", "state:enteredAt", "var:dayMs"] }, (d) => {
  const day = (d.get("var:dayMs") as number | undefined) ?? 86400000;
  return d.reached((d.get("state:enteredAt") as number) + day) ? "retry" : undefined;
});

export const Accounts = observe({ watch: ["form:accounts"] }, (d) => {
  const r = d.get("form:accounts") as Request | undefined;
  if (r?.status === "declined") return { event: "declined", assign: { status: "declined:accounts" } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  return v ? { event: "created", assign: { accounts: v } } : undefined;
});

export const Confirm = observe({ watch: ["var:published"] }, (d) => (d.get("var:published") ? "confirmed" : undefined));
