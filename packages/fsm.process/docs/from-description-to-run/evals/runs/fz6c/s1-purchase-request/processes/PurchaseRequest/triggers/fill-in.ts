import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
const DECLINED = "declined by the requester";
const blank = (s: unknown) => !String(s ?? "").trim();

export const FillIn = observe({ watch: ["form:fillIn"] }, (d) => {
  const r = d.get("form:fillIn") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (blank(v.item) || blank(v.reason)) return undefined; // the chart has no event for a blank text
  return { event: "filledIn", assign: { item: v.item, reason: v.reason, amountEur: v.amountEur } };
});
