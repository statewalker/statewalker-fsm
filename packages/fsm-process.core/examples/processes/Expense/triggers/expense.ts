// The Expense process's triggers: each observes its state's request and proposes the event its
// answer decides. The handlers (handlers/main/) ask.
import { observe } from "@statewalker/fsm-process.core/triggers";

type Request = {
  status: "open" | "answered" | "declined" | "expired" | "withdrawn";
  answer?: { action: "accept"; value: Record<string, unknown> } | { action: "decline" };
};

/** Once the expense is described (or the request declined), the review follows. */
export const Collect = observe({ watch: ["form:details"] }, (d) => {
  const r = d.get("form:details") as Request | undefined;
  return r?.status === "answered" || r?.status === "declined" ? "collected" : undefined;
});

/** The reviewer's decision is the event; a decline is `declined`. */
export const Review = observe({ watch: ["form:ok"] }, (d) => {
  const r = d.get("form:ok") as Request | undefined;
  const event =
    r?.status === "answered" && r.answer?.action === "accept"
      ? (r.answer.value.decision as string)
      : r?.status === "declined"
        ? "declined"
        : undefined;
  return event && { event, assign: { decision: event } };
});
