// Operations that need no outside system: what a rule on data cannot work out itself (it has no clock, no sum and no
// rounding). They are declared as any other, so the writer sees one kind of thing.
import type { Transport } from "./calls.ts";
import type { Connector } from "./operations.ts";

const number = { type: "number" };
const text = { type: "string" };
const object = (properties: Record<string, unknown>) => ({
  type: "object",
  required: Object.keys(properties),
  properties,
});

export const STANDARD: Connector = {
  system: "code",
  description: "Small calculations code does by itself. They never fail for a value that fits.",
  operations: {
    sum: {
      description: "Adds numbers up, rounded to two decimals.",
      effect: "read",
      input: object({ numbers: { type: "array", items: number } }),
      output: object({ sum: number }),
      example: { input: { numbers: [10.5, 2] }, output: { sum: 12.5 } },
    },
    daysSince: {
      description:
        "How many whole days have passed since a date or a time (ISO, UTC); negative for one to come.",
      effect: "read",
      input: object({ date: text }),
      output: object({ days: { type: "integer" } }),
      errors: { bad_date: "The text is no date." },
      example: { input: { date: "2026-03-01" }, output: { days: 3 } },
    },
    now: {
      description:
        "The time now: as ISO text in UTC, and as milliseconds (what a wait or a deadline takes).",
      effect: "read",
      input: { type: "object", properties: {} },
      output: object({ iso: text, ms: { type: "integer" } }),
      example: { output: { iso: "2026-03-04T09:00:00Z", ms: 1772614800000 } },
    },
  },
};

/** The transport of a host with the standard operations done in place. */
export function withStandard(transport: Transport, now: () => number = Date.now): Transport {
  return async (call) => {
    const [system, name] = call.operation.split(".");
    if (system !== STANDARD.system) return transport(call);
    const ok = (output: unknown) => ({ status: "ok" as const, output });
    if (name === "sum") {
      const all = (call.input.numbers as number[]).reduce((a, b) => a + b, 0);
      return ok({ sum: Math.round(all * 100) / 100 });
    }
    if (name === "daysSince") {
      const at = Date.parse(call.input.date);
      if (Number.isNaN(at))
        return { status: "refused", code: "bad_date", message: `${call.input.date} is no date` };
      return ok({ days: Math.floor((now() - at) / 86_400_000) });
    }
    return ok({ iso: new Date(now()).toISOString(), ms: now() });
  };
}
