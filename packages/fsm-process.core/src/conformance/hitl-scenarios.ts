// HITL scenarios: input requests answered over in-process A2UI connections (MessageChannel), each
// frame checked by the host when it can (`checkFrame`); runs recorded in the host's run store.
import { ClientStub } from "@statewalker/shared-views";
import type { AccessPolicy, Actor } from "../core/index.ts";
import type { HistoryEntry } from "../history/index.ts";
import type { StateViews } from "../hitl/index.ts";
import { type Setup, setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const bob: Actor = { kind: "person", id: "bob" };
const ann: Actor = { kind: "person", id: "ann" };
const helper: Actor = { kind: "agent", id: "helper" };
const everyone: AccessPolicy = { can: () => true, hasRole: () => false };
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** Expense: Collect asks for details, Review for an approval addressed to people. */
export function expenseLibrary(): Record<string, string> {
  return {
    "Expense/process.json": file({ name: "Expense", version: 1, description: "An expense." }),
    "Expense/process.fsm.json": file({
      key: "Expense",
      description: "Collect an expense, then review it.",
      outcome: "Reviewed.",
      transitions: [
        ["", "*", "Collect"],
        ["Collect", "collected", "Review"],
        ["Review", "approve", ""],
        ["Review", "reject", ""],
        ["Review", "declined", ""],
      ],
      states: [
        {
          key: "Collect",
          description: "Describe the expense.",
          outcome: "Described.",
          events: { collected: "Described." },
          outputs: { variables: [{ name: "expense", description: "The expense described." }] },
          asks: {
            details: {
              kind: "questions",
              message: "Describe the expense",
              schema: {
                type: "object",
                properties: {
                  title: { type: "string", title: "Title", minLength: 1 },
                  amount: { type: "number", title: "Amount", minimum: 0 },
                },
                required: ["title", "amount"],
              },
            },
          },
        },
        {
          key: "Review",
          description: "Review the expense.",
          outcome: "Decided.",
          events: { approve: "Approved.", reject: "Rejected.", declined: "Turned down." },
          outputs: { variables: [{ name: "decision", description: "What was decided." }] },
          asks: {
            ok: { kind: "approval", message: "Approve it?", addressee: { kinds: ["person"] } },
          },
        },
      ],
    }),
    // The handlers open the forms; nothing waits for a person. The triggers observe the answers
    // and bind them to variables in the step they commit (statewalker-root#694).
    "Expense/handlers/main/expense.ts": [
      `export function Collect(ctx: any) {`,
      `  ctx.form("details");`,
      `}`,
      `export function Review(ctx: any) {`,
      `  ctx.form("ok");`,
      `}`,
      ``,
    ].join("\n"),
    "Expense/triggers/expense.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Collect = observe({ watch: ["form:details"] }, (d) => {`,
      `  const r: any = d.get("form:details");`,
      `  return r?.status === "answered"`,
      `    ? { event: "collected", assign: { expense: r.answer.value } }`,
      `    : undefined;`,
      `});`,
      `export const Review = observe({ watch: ["form:ok"] }, (d) => {`,
      `  const r: any = d.get("form:ok");`,
      `  const event =`,
      `    r?.status === "answered"`,
      `      ? r.answer.value.decision`,
      `      : r?.status === "declined"`,
      `        ? "declined"`,
      `        : undefined;`,
      `  return event && { event, assign: { decision: event } };`,
      `});`,
      ``,
    ].join("\n"),
  };
}

type Client = { client: ClientStub; problems: string[]; close(): void };

/** A client of `actor` over a fresh MessageChannel; every frame goes through the host's check. */
async function connect(host: ScenarioHost, views: StateViews, run: string, actor: Actor) {
  const { port1, port2 } = new MessageChannel();
  const problems: string[] = [];
  const client = new ClientStub(`${actor.id}-client`);
  client.onFrame((direction, frame) => {
    const problem = host.checkFrame?.(direction, frame);
    if (problem) problems.push(problem);
  });
  const stop = await views.connect(run, actor, port1);
  client.connect(port2);
  return {
    client,
    problems,
    close() {
      stop();
      client.close();
      port1.close();
      port2.close();
    },
  } satisfies Client;
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

/**
 * The id of the client's surface `key`, once its data model arrived too: a write before that
 * carries no base version and is refused stale. Frames are separate tasks in browsers.
 */
async function surface(client: ClientStub, key: string) {
  const find = () =>
    client.surfaceIds().find((id) => id.endsWith(`/${key}`) && client.version(id) !== undefined);
  for (let i = 0; i < 400 && !find(); i++) await new Promise((r) => setTimeout(r, 10));
  const id = find();
  check(id, `the client shows the surface ${key}: ${json(client.surfaceIds())}`);
  return id;
}

/** Runs `body` with clients it opens, then checks their frames and closes them. */
async function withClients(
  host: ScenarioHost,
  s: Setup,
  body: (open: (actor: Actor, views?: StateViews) => Promise<ClientStub>) => Promise<void>,
) {
  const clients: Client[] = [];
  try {
    await body(async (actor, views) => {
      const c = await connect(host, views ?? (s.views as StateViews), "r1", actor);
      clients.push(c);
      return c.client;
    });
    for (const c of clients) check(!c.problems.length, `frames: ${c.problems.join("\n")}`);
  } finally {
    for (const c of clients) c.close();
  }
}

const accept = (value: Record<string, unknown>) => ({ action: "accept", value });

async function answers(s: Setup): Promise<HistoryEntry[]> {
  const out: HistoryEntry[] = [];
  for await (const e of s.history.entries("r1", "root")) if (e.type === "answer") out.push(e);
  return out;
}

async function drafts(s: Setup): Promise<HistoryEntry[]> {
  const out: HistoryEntry[] = [];
  for await (const e of s.history.entries("r1", "root")) if (e.type === "draft") out.push(e);
  return out;
}

/**
 * `Envelope`: its one leaf opens the form `details` (with a deadline) with overrides and offers
 * the action `go`, and keeps what `ctx.form` and `ctx.action` returned in its variables.
 */
function envelopeLibrary(): Record<string, string> {
  return {
    "Envelope/process.json": file({ name: "Envelope", version: 1, description: "A form." }),
    "Envelope/process.fsm.json": file({
      key: "Envelope",
      description: "Open a form.",
      outcome: "Opened.",
      transitions: [
        ["", "*", "Open"],
        ["Open", "done", ""],
      ],
      states: [
        {
          key: "Open",
          description: "Open the form.",
          outcome: "Opened.",
          events: { done: "Done." },
          outputs: {
            variables: [
              { name: "form", description: "What ctx.form returned." },
              { name: "action", description: "What ctx.action returned." },
            ],
          },
          asks: {
            details: {
              kind: "questions",
              message: "Describe it",
              deadline: "1h",
              onExpiry: "default",
              default: { title: "none" },
              schema: {
                type: "object",
                properties: { title: { type: "string", title: "Title" } },
                required: ["title"],
              },
            },
          },
        },
      ],
    }),
    "Envelope/handlers/main/open.ts": [
      `export function Open(ctx: any) {`,
      `  ctx.variables.form = ctx.form("details", { message: "Describe the trip", display: "**Trip**" });`,
      `  ctx.variables.action = ctx.action("go", { label: "Go" });`,
      `}`,
      ``,
    ].join("\n"),
    "Envelope/triggers/open.ts": `export const Open = { watch: [], observe: () => undefined };\n`,
  };
}

export const hitlScenarios: Scenario[] = [
  {
    name: "hitl: what a handler's ctx.form and ctx.action return is what the engine records",
    replay: false,
    // Not in the replay mode: its handler copies what ctx.form returns into a variable, and on
    // workerd the deadline the isolate returns when the form opens may differ from the recorded
    // one by the call's own time (the drift this scenario allows), so the variable depends on
    // whether the form opened in that reload.
    async run(host) {
      const s = await setup(host, envelopeLibrary());
      const run = await s.engine.start({
        process: s.hashes.get("Envelope") as string,
        actor: user,
        runId: "r1",
      });
      const root = () => run.snapshot().find((i) => i.instance === "root");
      for (let i = 0; i < 200 && root()?.variables.action === undefined; i++) {
        await new Promise((r) => setTimeout(r, 2));
      }
      await s.history.settled("r1");
      const records = root()?.stateData ?? [];
      const request = records.find((r) => r.type === "request" && r.key === "details");
      const view = records.find((r) => r.type === "view" && r.key === "actions");
      const recorded = request?.type === "request" ? request.request : undefined;
      const returned = root()?.variables.form as { deadline?: number } | undefined;
      check(
        typeof recorded?.deadline === "number" && typeof returned?.deadline === "number",
        `both carry a deadline: ${json({ recorded, returned })}`,
      );
      // The handler's clock may differ from the engine's by the call's own time.
      const drift = Math.abs((recorded?.deadline ?? 0) - (returned?.deadline ?? 0));
      check(drift < 1000, `the deadlines agree: ${drift} ms apart`);
      // Compared with sorted keys, the deadline aside.
      const without = (r: unknown) =>
        JSON.stringify({ ...(r as object), deadline: 0 }, (_, v) =>
          v && typeof v === "object" && !Array.isArray(v)
            ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
            : v,
        );
      check(
        without(returned) === without(recorded),
        `ctx.form returns the recorded envelope: ${json({ returned, recorded })}`,
      );
      const offered = view?.type === "view" ? view.actions?.go : undefined;
      check(
        json(root()?.variables.action) === json(offered) && offered?.label === "Go",
        `ctx.action returns the recorded action: ${json({ returned: root()?.variables.action, offered })}`,
      );
    },
  },
  {
    name: "hitl: two subscribers answer at once; the first wins, the other is refused stale",
    replay: true,
    async run(host) {
      const s = await setup(host, expenseLibrary(), { policy: everyone, views: true });
      const run = await s.engine.start({
        process: s.hashes.get("Expense") as string,
        actor: user,
        runId: "r1",
      });
      await withClients(host, s, async (open) => {
        const a = await open(bob);
        const b = await open(ann);
        const details = await surface(a, "details");
        await surface(b, "details");
        run.control.hold();
        const [first, second] = await Promise.all([
          a.write(details, "/answer", accept({ title: "Taxi", amount: 12 })),
          b.write(details, "/answer", accept({ title: "Bus", amount: 2 })),
        ]);
        check(first.accepted, `the first answer is accepted: ${json(first)}`);
        check(
          !second.accepted && "refusal" in second && second.refusal === "stale",
          `the second is refused stale: ${json(second)}`,
        );
        check(a.refusals.length === 0, "the winner hears of no refusal");
        run.control.release();
        await surface(a, "ok");
      });
      const recorded = await answers(s);
      check(
        recorded.length === 1 &&
          json(recorded[0].type === "answer" && recorded[0].actor) === json(bob),
        `one answer is recorded, with its actor: ${json(recorded)}`,
      );
    },
  },
  {
    name: "hitl: a decline ends the request and the run moves on",
    replay: true,
    async run(host) {
      const s = await setup(host, expenseLibrary(), { policy: everyone, views: true });
      const run = await s.engine.start({
        process: s.hashes.get("Expense") as string,
        actor: user,
        runId: "r1",
      });
      await withClients(host, s, async (open) => {
        const a = await open(bob);
        const details = await surface(a, "details");
        await a.write(details, "/answer", accept({ title: "Taxi", amount: 12 }));
        const ok = await surface(a, "ok");
        await a.write(ok, "/decline/reason", "not mine");
        const declined = await a.run(ok, { name: "decline", context: { base: a.version(ok) } });
        check(declined.accepted, `the decline is accepted: ${json(declined)}`);
      });
      const end = await run.finished;
      check(end.event === "declined", `the run ends declined: ${json(end)}`);
      const recorded = await answers(s);
      check(
        json(recorded.map((e) => e.type === "answer" && e.answer)) ===
          json([accept({ title: "Taxi", amount: 12 }), { action: "decline", reason: "not mine" }]),
        `the answers are recorded: ${json(recorded)}`,
      );
    },
  },
  {
    name: "hitl: a non-addressee sees the request read-only and its answer is refused",
    replay: true,
    async run(host) {
      const s = await setup(host, expenseLibrary(), { policy: everyone, views: true });
      await s.engine.start({
        process: s.hashes.get("Expense") as string,
        actor: user,
        runId: "r1",
      });
      await withClients(host, s, async (open) => {
        const person = await open(bob);
        const agent = await open(helper);
        const details = await surface(person, "details");
        await person.write(details, "/answer", accept({ title: "Taxi", amount: 12 }));
        const ok = await surface(agent, "ok");
        const readOnly = agent
          .surface(ok)
          ?.components.some(
            (c) =>
              (c.metadata as { extensions?: { sw_views?: { readOnly?: boolean } } } | undefined)
                ?.extensions?.sw_views?.readOnly,
          );
        check(readOnly, "the agent's inputs are read-only");
        const refused = await agent.write(ok, "/answer", accept({ decision: "approve" }));
        check(
          !refused.accepted && "refusal" in refused && refused.refusal === "not-writable",
          `the agent's answer is refused not-writable: ${json(refused)}`,
        );
      });
    },
  },
  {
    name: "hitl: a run restored with an open request serves it again, and its answer moves it on",
    replay: true,
    async run(host) {
      const s = await setup(host, expenseLibrary(), { policy: everyone, views: true });
      await s.engine.start({
        process: s.hashes.get("Expense") as string,
        actor: user,
        runId: "r1",
      });
      await withClients(host, s, async (open) => {
        const a = await open(bob);
        const details = await surface(a, "details");
        await a.write(details, "/answer", accept({ title: "Taxi", amount: 12 }));
        await surface(a, "ok");
      });
      // Another engine, as after a restart: the run comes back from its repository.
      const next = s.another();
      const resumed = await next.history.resume("r1");
      await withClients(host, s, async (open) => {
        const a = await open(bob, next.views);
        const ok = await surface(a, "ok");
        const model = a.model(ok) as { request?: { status?: string } };
        check(model.request?.status === "open", `the request is open: ${json(model)}`);
        const outcome = await a.write(ok, "/answer", accept({ decision: "approve" }));
        check(outcome.accepted, `the answer is accepted: ${json(outcome)}`);
      });
      const end = await resumed.finished;
      check(end.event === "approve", `the resumed run ends approved: ${json(end)}`);
    },
  },
  {
    name: "hitl: a half-filled form survives an unload with its drafts, until it is submitted",
    replay: true,
    async run(host) {
      const s = await setup(host, expenseLibrary(), { policy: everyone, views: true });
      await s.engine.start({
        process: s.hashes.get("Expense") as string,
        actor: user,
        runId: "r1",
      });
      await withClients(host, s, async (open) => {
        const a = await open(bob);
        const details = await surface(a, "details");
        await a.write(details, "/draft/title", "Taxi");
        await a.write(details, "/draft/amount", "12");
        // The drafts are data: recorded in the run's history like an answer.
        for (let i = 0; i < 400 && (await drafts(s)).length < 2; i++) await tick();
        const recorded = await drafts(s);
        check(recorded.length === 2, `two drafts are recorded: ${json(recorded)}`);
      });
      // Another engine, as after an unload: the form comes back from the store with its drafts.
      const next = s.another();
      const resumed = await next.history.resume("r1");
      await withClients(host, s, async (open) => {
        const a = await open(ann, next.views);
        const details = await surface(a, "details");
        const model = a.model(details) as { draft?: Record<string, unknown> };
        check(
          model.draft?.title === "Taxi" && model.draft?.amount === "12",
          `the drafts are served again: ${json(model)}`,
        );
        const submitted = await a.run(details, {
          name: "submit",
          context: { base: a.version(details) },
        });
        check(submitted.accepted, `the drafts are submitted: ${json(submitted)}`);
        const ok = await surface(a, "ok");
        const outcome = await a.write(ok, "/answer", accept({ decision: "approve" }));
        check(outcome.accepted, `the approval is accepted: ${json(outcome)}`);
      });
      const end = await resumed.finished;
      check(end.event === "approve", `the run ends approved: ${json(end)}`);
      const snapshot = resumed.snapshot().find((i) => i.instance === "root");
      check(
        json(snapshot?.variables.expense) === json({ title: "Taxi", amount: 12 }),
        `the expense is what the drafts held: ${json(snapshot?.variables)}`,
      );
    },
  },
];
