import { observe } from "@statewalker/fsm.process/triggers";

type Request = { status: string; answer?: { value?: any } };
const DECLINED = "declined by the requester";
const blank = (s: unknown) => !String(s ?? "").trim();

export const Order = observe({ watch: ["form:order"] }, (d) => {
  const r = d.get("form:order") as Request | undefined;
  if (r?.status === "declined") return { event: "rejected", assign: { status: DECLINED } };
  const v = r?.status === "answered" ? r.answer?.value : undefined;
  if (!v) return undefined;
  if (blank(v.orderNumber)) return undefined; // the chart has no event for a blank number
  return { event: "ordered", assign: { orderNumber: v.orderNumber } };
});
