import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
const DECLINED = "declined by the requester";
const UNCHANGED = "Check: change the item, the reason or the amount, and leave no text blank."; // handlers/main/edit-request.ts shows this same text
const blank = (s: unknown) => !String(s ?? "").trim();

export const EditRequest = observe({ watch: ["form:editRequest", "var:item", "var:reason", "var:amountEur"] }, (d) => {
  const r = d.get("form:editRequest") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  const changed = v.item !== d.get("var:item") || v.reason !== d.get("var:reason") || v.amountEur !== d.get("var:amountEur");
  if (!changed || blank(v.item) || blank(v.reason)) return { event: "unchanged", facts: { reason: UNCHANGED } };
  return { event: "edited", assign: { item: v.item, reason: v.reason, amountEur: v.amountEur } };
});
