// The conformance scenarios of the step API (statewalker/statewalker-root#884): workflow code
// written against Cloudflare's API, and what is done to its instance meanwhile. Each engine runs
// the same code and must observe the same steps and results. The code is also shipped as source
// to the isolates that run process code (statewalker/statewalker-fsm#474): it refers to nothing
// but its parameters and the globals.
import type { WorkflowCode, WorkflowStep, WorkflowStepEvent } from "../../src/workflows/index.ts";

/** What a scenario does to a running instance. */
export type Driver = {
  /** Moves the instance's clock by `ms`, letting it run. */
  advance(ms: number): Promise<void>;
  /** Sends an event to the instance (`sendEvent`). */
  send(type: string, payload: unknown): Promise<void>;
};

export type Scenario = {
  name: string;
  params?: Record<string, unknown>;
  code: WorkflowCode;
  drive(d: Driver): Promise<void>;
};

/** What an engine observed: the instance's end and its step events. */
export type Observed = {
  status: string;
  output?: unknown;
  error?: { name: string; message: string };
  steps: WorkflowStepEvent[];
};

const MINUTE = 60_000;
const code = (run: (event: { payload: unknown }, step: WorkflowStep) => Promise<unknown>) => ({
  run,
});

export const scenarios: Scenario[] = [
  {
    name: "steps, a retried step and a sleep",
    params: { order: 7 },
    code: code(async (event, step) => {
      const order = await step.do("read order", async () => event.payload);
      const charged = await step.do(
        "charge",
        { retries: { limit: 3, delay: "1 second", backoff: "linear" } },
        async (ctx) => {
          if (ctx.attempt < 3) throw new Error(`gateway down (${ctx.attempt})`);
          return { charged: order, attempt: ctx.attempt };
        },
      );
      await step.sleep("cool down", "2 minutes");
      const shipped = await step.do("ship", async (ctx) => ({ ...charged, step: ctx.step }));
      return { shipped };
    }),
    drive: async (d) => {
      await d.advance(1000);
      await d.advance(2000);
      await d.advance(2 * MINUTE);
    },
  },
  {
    name: "an event waited for, sent later",
    code: code(async (_event, step) => {
      const approval = await step.waitForEvent<{ by: string }>("approval", {
        type: "approve",
        timeout: "1 hour",
      });
      return step.do("apply", async () => ({ by: approval.payload.by, type: approval.type }));
    }),
    drive: async (d) => {
      await d.advance(30 * MINUTE);
      await d.send("approve", { by: "ann" });
    },
  },
  {
    name: "an event sent before it is waited for",
    code: code(async (_event, step) => {
      await step.sleep("first", "10 seconds");
      const e = await step.waitForEvent("early", { type: "ping" });
      return e.payload;
    }),
    drive: async (d) => {
      await d.send("ping", { n: 1 });
      await d.advance(10_000);
    },
  },
  {
    name: "an event wait that times out, handled",
    code: code(async (_event, step) => {
      try {
        await step.waitForEvent("reply", { type: "reply", timeout: "1 minute" });
        return "replied";
      } catch (e) {
        return { name: (e as Error).name, message: (e as Error).message };
      }
    }),
    drive: async (d) => {
      await d.advance(MINUTE);
    },
  },
  {
    name: "a NonRetryableError not handled",
    code: code(async (_event, step) => {
      await step.do("validate", async () => {
        // Cloudflare's NonRetryableError, which every engine knows by its name: made here, as
        // the code may not refer to anything outside it.
        throw Object.assign(new Error("bad input"), { name: "NonRetryableError" });
      });
      return "unreachable";
    }),
    drive: async () => {},
  },
  {
    name: "retries exhausted",
    code: code(async (_event, step) => {
      await step.do("call", { retries: { limit: 1, delay: 500, backoff: "constant" } }, () => {
        throw new TypeError("still down");
      });
    }),
    drive: async (d) => {
      await d.advance(500);
    },
  },
  {
    name: "an attempt timed out, then retried",
    code: code(async (_event, step) =>
      step.do(
        "slow",
        { retries: { limit: 1, delay: "5 seconds" }, timeout: "30 seconds" },
        (ctx) => (ctx.attempt === 1 ? new Promise(() => {}) : "fast enough"),
      ),
    ),
    drive: async (d) => {
      await d.advance(30_000);
      await d.advance(5_000);
    },
  },
  {
    name: "a delay function and a sensitive output",
    code: code(async (_event, step) => {
      const token = await step.do(
        "token",
        {
          retries: { limit: 2, delay: ({ ctx }) => `${ctx.attempt * 3} seconds` },
          sensitive: "output",
        },
        (ctx) => {
          if (ctx.attempt === 1) throw new Error("try again");
          return "secret";
        },
      );
      return token.length;
    }),
    drive: async (d) => {
      await d.advance(3000);
    },
  },
];
