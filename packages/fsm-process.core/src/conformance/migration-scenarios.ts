// Migration scenarios (statewalker-root#663): an operator moves a running run to a changed
// process, only on request, at a quiet point, through the ladder (same hash, migration scripts in
// order, automatic remap of uniquely named leaves, checks, an agent-written script a person
// approves) and a required dry run; only a clean dry run applies, as one `migrate` entry per
// instance with a full run commit. Undo is Restart from here before it.
import { type Actor, filesProcessLibrary } from "../core/index.ts";
import { createEngineApi, type EngineApi, type MigrationReport } from "../debug/index.ts";
import type { HistoryEntry, MigrateEntry, StepEntry } from "../history/index.ts";
import { alice, apiSetup, bob, grantsPolicy, until } from "./api-scenarios.ts";
import type { Scenario } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/**
 * A migration step of a process folder, in the authoring shape (definitions/migrations.ts):
 * `migrations/<from>-<to>.json` (`from`, `to`, the state renames) and, when it changes data, a
 * pure `migrate(input, ctx)` in `migrations/<from>-<to>.ts`.
 */
export function migrationStep(options: {
  from: number;
  to: number;
  states?: Record<string, string>;
  /** The expression `migrate` returns (input, ctx in scope); no `.ts` when absent. */
  migrate?: string;
}): Record<string, string> {
  const { from, to, states, migrate } = options;
  const name = `${from}-${to}`;
  return {
    [`${name}.json`]: file({ from, to, ...(states ? { states } : {}) }),
    ...(migrate
      ? { [`${name}.ts`]: `export const migrate = (input: any, ctx: any) => (${migrate});\n` }
      : {}),
  };
}

type OrderShape = {
  version: number;
  /** The name of the state that fills the order in (`Fill`). */
  fill?: string;
  /** The name of the state that approves it (`Approve`). */
  approve?: string;
  /** A compound state the fill state moved into. */
  wrap?: string;
  /** The type of the order's `amount` (`number`). */
  amount?: "number" | "string";
  /** Migration steps' files, by file name in `migrations/`. */
  migrations?: Record<string, string>;
};

/**
 * `Order`, in one of its versions: a fill state opens the form `details`; its answer becomes the
 * variable `order` and the run moves to an approve state, which opens `ok`; approved, it ends.
 */
export function orderLibrary(shape: OrderShape): Record<string, string> {
  const fill = shape.fill ?? "Fill";
  const approve = shape.approve ?? "Approve";
  const fillState = {
    key: fill,
    description: "Fill the order in.",
    outcome: "Filled.",
    events: { filled: "Filled." },
    outputs: { variables: [{ name: "order", description: "The order." }] },
    asks: {
      details: {
        kind: "questions",
        message: "The order",
        schema: {
          type: "object",
          properties: { amount: { type: shape.amount ?? "number", title: "Amount" } },
          required: ["amount"],
        },
      },
    },
  };
  const first = shape.wrap
    ? {
        key: shape.wrap,
        description: "Take the order in.",
        outcome: "Taken.",
        events: { filled: "Filled." },
        transitions: [["", "*", fill]],
        states: [fillState],
      }
    : fillState;
  const files: Record<string, string> = {
    "Order/process.json": file({
      name: "Order",
      version: shape.version,
      description: "An order.",
    }),
    "Order/process.fsm.json": file({
      key: "Order",
      description: "Fill an order in, then approve it.",
      outcome: "Approved.",
      transitions: [
        ["", "*", first.key],
        [first.key, "filled", approve],
        [approve, "approved", ""],
      ],
      states: [
        first,
        {
          key: approve,
          description: "Approve the order.",
          outcome: "Approved.",
          events: { approved: "Approved." },
          outputs: { variables: [{ name: "approved", required: false }] },
          asks: { ok: { kind: "approval", message: "Approve it?" } },
        },
      ],
    }),
    "Order/handlers/main/order.ts": [
      `export function ${fill}(ctx: any) {`,
      `  ctx.form("details");`,
      `}`,
      `export function ${approve}(ctx: any) {`,
      `  ctx.form("ok");`,
      `}`,
      ``,
    ].join("\n"),
    "Order/triggers/order.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const ${fill} = observe({ watch: ["form:details"] }, (d) => {`,
      `  const r: any = d.get("form:details");`,
      `  return r?.status === "answered" ? { event: "filled", assign: { order: r.answer.value } } : undefined;`,
      `});`,
      `export const ${approve} = observe({ watch: ["form:ok"] }, (d) =>`,
      `  (d.get("form:ok") as any)?.status === "answered" ? "approved" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
  };
  for (const [name, source] of Object.entries(shape.migrations ?? {})) {
    files[`Order/migrations/${name}`] = source;
  }
  return files;
}

/** Order 1 → 2: `Fill` is `Enter`, and every order gets a currency and a note. */
const toTwo = migrationStep({
  from: 1,
  to: 2,
  states: { Fill: "Enter" },
  migrate: `{ variables: { ...input.variables, currency: "EUR" }, files: { "notes.txt": "migrated from " + ctx.from + "\\n" } }`,
});
/** Order 2 → 3: `Approve` is `Check`. */
const toThree = migrationStep({ from: 2, to: 3, states: { Approve: "Check" } });

const order = {
  v1: orderLibrary({ version: 1 }),
  v2: orderLibrary({ version: 2, fill: "Enter", migrations: toTwo }),
  v3: orderLibrary({
    version: 3,
    fill: "Enter",
    approve: "Check",
    migrations: { ...toTwo, ...toThree },
  }),
};

const hashOf = (bundles: Array<{ manifest: { name: string; hash: string } }>, name = "Order") =>
  bundles.find((b) => b.manifest.name === name)?.manifest.hash as string;

async function refused(promise: Promise<unknown>, name: string) {
  try {
    await promise;
  } catch (error) {
    check((error as Error).name === name, `expected ${name}, got ${error}`);
    return error as Error & { report?: MigrationReport };
  }
  check(false, `expected ${name}, but it was accepted`);
  throw new Error("unreachable");
}

/** Starts `Order` as `r1` and waits until it rests in its fill state with the form open. */
async function startOrder(api: EngineApi, engine: { data(run: string): unknown }, run = "r1") {
  await api.start(alice, { process: "Order", runId: run });
  await until(
    async () => (await api.stateData(alice, run)).some((i) => i.record.type === "request"),
    `the form of ${run}`,
  );
  void engine;
}

const entriesOf = async (api: EngineApi, run: string) => (await api.history(alice, run)).entries;
const migrateEntries = (entries: HistoryEntry[]) =>
  entries.filter((e): e is MigrateEntry => e.type === "migrate");

const accept = (value: Record<string, unknown>) => ({ action: "accept" as const, value });

/** Builds every version of `Order`, publishes the first, and starts `r1` in it. */
async function orderSetup(
  host: Parameters<Scenario["run"]>[0],
  versions: Array<Record<string, string>>,
  options: Parameters<typeof apiSetup>[3] = {},
  policy = grantsPolicy({ alice: ["*"] }),
) {
  const [first, ...later] = versions;
  const s = await apiSetup(host, first as Record<string, string>, policy, {
    ...options,
    versions: later,
  });
  await s.api.publish(alice, s.bundles);
  await startOrder(s.api, s.engine);
  return s;
}

export const migrationScenarios: Scenario[] = [
  {
    name: "migration: a live run whose migration fails to apply is resumed unchanged",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1, order.v2]);
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      // A history whose migration fails when it writes (a full disk, a run that moved on).
      const api = createEngineApi({
        engine: s.engine,
        history: { ...s.history, migrate: () => Promise.reject(new Error("disk full")) },
        library: filesProcessLibrary(s.runStore.files),
      });
      await refused(api.migrate(alice, "r1", { to: "Order" }), "Error");
      check(s.engine.handle("r1"), "the run is live again");
      const [root] = await s.api.instances(alice, "r1");
      check(root.hash === hashOf(s.bundles), `the run is unchanged: ${json(root.hash)}`);
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Fill", key: "details" },
        accept({ amount: 5 }),
      );
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) => i.record.type === "request" && i.record.state === "Approve",
          ),
        "the run goes on",
      );
    },
  },
  {
    name: "migration: a restore inside a migration's writes reads the run once migrated",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1, order.v2]);
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      await s.api.migrate(alice, "r1", { to: "Order" });
      const entries = await entriesOf(s.api, "r1");
      const migrate = migrateEntries(entries)[0] as MigrateEntry;
      const write = entries.find((e) => e.type === "write" && e.stamp < migrate.stamp);
      check(
        write && migrate.act.first === write.stamp,
        `the act begins at its writes: ${json(migrate.act)}`,
      );
      const inside = await s.history.restore("r1", write.stamp);
      const [root] = inside.instances;
      check(
        inside.run.hash === hashOf(v2) &&
          root?.hash === hashOf(v2) &&
          (await inside.read("root", "notes.txt")) === "migrated from 1\n",
        `inside the act, the run is migrated whole: ${json({ run: inside.run.hash, root: root?.hash })}`,
      );
      const step = entries
        .filter((e) => e.type === "step" && e.stamp < write.stamp)
        .pop() as StepEntry;
      const before = await s.history.restore("r1", step.stamp);
      check(
        before.run.hash === hashOf(s.bundles) &&
          before.instances[0]?.hash === hashOf(s.bundles) &&
          (await before.read("root", "notes.txt")) === undefined,
        "before the act, the run is not migrated at all",
      );
    },
  },
  {
    name: "migration: a run at rest is released from memory and resumes from its checkpoint",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1]);
      await s.api.pause(alice, "r1");
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Fill", key: "details" },
        accept({ amount: 4 }),
      );
      await until(
        async () => (await s.api.control(alice, "r1")).held.length > 0,
        "a held proposal",
      );
      check(!s.engine.release("r1"), "a run whose gate holds a proposal is not released");
      await s.api.continue(alice, "r1");
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) => i.record.type === "request" && i.record.state === "Approve",
          ),
        "the approval",
      );
      await s.history.settled("r1");
      const before = await s.api.instances(alice, "r1");
      check(s.engine.release("r1"), "a run at rest is released");
      check(!s.engine.handle("r1") && !s.engine.release("r1"), "it is no longer live");
      await s.history.resume("r1");
      check(
        json(await s.api.instances(alice, "r1")) === json(before),
        "resumed, it is where it rested",
      );
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Approve", key: "ok" },
        accept({ decision: "approve" }),
      );
      await until(async () => (await s.api.run(alice, "r1")).status === "completed", "the end");
    },
  },
  {
    name: "migration: a deploy changes nothing for running runs; runs are listed by pinned hash",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1, order.v2]);
      const [v2] = s.versions;
      const v1hash = hashOf(s.bundles);
      const v2hash = hashOf(v2);
      await s.api.publish(alice, v2);
      const [root] = await s.api.instances(alice, "r1");
      check(root.hash === v1hash, `r1 keeps its pinned process: ${json(root.hash)}`);
      await s.api.start(alice, { process: "Order", runId: "r2" });
      const pinned1 = (await s.api.runs(alice, { pinned: v1hash })).map((r) => r.run);
      const pinned2 = (await s.api.runs(alice, { pinned: v2hash })).map((r) => r.run);
      check(
        json(pinned1) === json(["r1"]) && json(pinned2) === json(["r2"]),
        `runs by pinned hash: ${json({ pinned1, pinned2 })}`,
      );
    },
  },
  {
    name: "migration: the same hash changes nothing",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1]);
      const before = await entriesOf(s.api, "r1");
      const report = await s.api.dryRunMigration(alice, "r1", { to: hashOf(s.bundles) });
      check(
        report.clean && report.same === true && report.problems.length === 0,
        `nothing to migrate: ${json(report)}`,
      );
      const applied = await s.api.migrate(alice, "r1", { to: "Order" });
      check(applied.same === true, `applying the same hash is a no-op: ${json(applied)}`);
      check(json(await entriesOf(s.api, "r1")) === json(before), "the history is unchanged");
    },
  },
  {
    name: "migration: scripts run in order, rename states, migrate data and keep drafts and timers",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1, order.v2, order.v3]);
      const [v2, v3] = s.versions;
      await s.api.publish(alice, [...v2, ...v3]);
      const data = s.engine.data("r1");
      check(data, "r1 is live");
      await data.draft(
        { instance: "root", state: "Fill", key: "details" },
        { value: { amount: 7 } },
        alice,
      );
      const [before] = await s.api.instances(alice, "r1");
      const enteredAt = before.triggers?.find((t) => t.state === "Fill")?.enteredAt;
      const report = await s.api.dryRunMigration(alice, "r1", { to: "Order" });
      const [root] = report.instances;
      check(
        report.clean &&
          report.to === hashOf(v3) &&
          json(root.scripts) === json(["1-2", "2-3"]) &&
          json(root.path) === json(["Order", "Enter"]),
        `the dry run: ${json(report)}`,
      );
      // The dry run wrote nothing.
      check(migrateEntries(await entriesOf(s.api, "r1")).length === 0, "a dry run writes no entry");
      const applied = await s.api.migrate(alice, "r1", { to: "Order" });
      check(applied.clean, `applied: ${json(applied)}`);
      const entries = await entriesOf(s.api, "r1");
      const [entry] = migrateEntries(entries);
      check(
        entry &&
          entry.from.hash === hashOf(s.bundles) &&
          entry.to.hash === hashOf(v3) &&
          json(entry.scripts) === json(["1-2", "2-3"]) &&
          entry.actor.id === "alice",
        `one migrate entry: ${json(entry)}`,
      );
      const info = await s.api.run(alice, "r1");
      check(info.hash === hashOf(v3), `the run is pinned to the new hash: ${json(info)}`);
      const pinned = (await s.api.runs(alice, { pinned: hashOf(v3) })).map((r) => r.run);
      check(json(pinned) === json(["r1"]), `listed by its new hash: ${json(pinned)}`);
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) => i.record.type === "request" && i.record.state === "Enter",
          ),
        "the renamed form",
      );
      const [after] = await s.api.instances(alice, "r1");
      const form = after.stateData?.find((r) => r.type === "request");
      check(
        after.hash === hashOf(v3) &&
          json(after.machine.path) === json(["Order", "Enter"]) &&
          after.variables.currency === "EUR" &&
          form?.type === "request" &&
          json(form.draft) === json({ value: { amount: 7 } }) &&
          after.triggers?.find((t) => t.state === "Enter")?.enteredAt === enteredAt,
        `the migrated instance keeps its draft and its visit's time: ${json(after)}`,
      );
      check(
        (await s.api.readFile(alice, "r1", "root", "notes.txt")) === "migrated from 1\n",
        "the script wrote its file",
      );
      // The run goes on in the new version: answered and approved, it ends.
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Enter", key: "details" },
        accept({ amount: 7 }),
      );
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) => i.record.type === "request" && i.record.state === "Check",
          ),
        "the approval in Check",
      );
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Check", key: "ok" },
        accept({ decision: "approve" }),
      );
      await until(async () => (await s.api.run(alice, "r1")).status === "completed", "the end");
    },
  },
  {
    name: "migration: uniquely named active leaves are remapped automatically",
    replay: true,
    async run(host) {
      const nested = orderLibrary({ version: 2, wrap: "Intake" });
      const s = await orderSetup(host, [order.v1, nested]);
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      const report = await s.api.migrate(alice, "r1", { to: hashOf(v2) });
      const [root] = report.instances;
      check(
        report.clean &&
          json(root.path) === json(["Order", "Intake", "Fill"]) &&
          json(root.remap) === json({ Fill: "Intake/Fill" }) &&
          root.scripts.length === 0,
        `remapped: ${json(report)}`,
      );
      const [entry] = migrateEntries(await entriesOf(s.api, "r1"));
      check(json(entry?.remap) === json({ Fill: "Intake/Fill" }), `recorded: ${json(entry)}`);
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Fill", key: "details" },
        accept({ amount: 1 }),
      );
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) => i.record.type === "request" && i.record.state === "Approve",
          ),
        "the approval after the remapped fill",
      );
    },
  },
  {
    name: "migration: a dry run that leaves problems fails, and nothing changes",
    replay: true,
    async run(host) {
      // Version 2 has no Fill and no script mapping it: the active leaf has no place.
      const broken = orderLibrary({ version: 2, fill: "Collect" });
      const s = await orderSetup(host, [order.v1, broken]);
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      const before = await entriesOf(s.api, "r1");
      const [instance] = await s.api.instances(alice, "r1");
      const report = await s.api.dryRunMigration(alice, "r1", { to: hashOf(v2) });
      check(
        !report.clean &&
          report.problems.some(
            (p) => p.instance === "root" && p.code === "path" && /Fill/.test(p.message),
          ),
        `the dry run names the problem: ${json(report)}`,
      );
      const error = await refused(s.api.migrate(alice, "r1", { to: hashOf(v2) }), "MigrationError");
      check(!error.report?.clean, `the error carries the report: ${json(error.report)}`);
      check(json(await entriesOf(s.api, "r1")) === json(before), "the history is unchanged");
      const [after] = await s.api.instances(alice, "r1");
      check(json(after) === json(instance), `the run is unchanged: ${json(after)}`);
      check((await s.api.run(alice, "r1")).hash === hashOf(s.bundles), "still pinned to 1");
      // It still runs in version 1.
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Fill", key: "details" },
        accept({ amount: 2 }),
      );
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) => i.record.type === "request" && i.record.state === "Approve",
          ),
        "the approval in version 1",
      );
    },
  },
  {
    name: "migration: an open request whose draft the new schema refuses is withdrawn and asked again",
    replay: true,
    async run(host) {
      const strings = orderLibrary({ version: 2, amount: "string" });
      const s = await orderSetup(host, [order.v1, strings]);
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      const data = s.engine.data("r1");
      check(data, "r1 is live");
      await data.draft(
        { instance: "root", state: "Fill", key: "details" },
        { value: { amount: 7 } },
        alice,
      );
      const report = await s.api.migrate(alice, "r1", { to: hashOf(v2) });
      check(
        report.clean && json(report.instances[0].withdrawn) === json(["Fill/details"]),
        `the request is withdrawn: ${json(report)}`,
      );
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) =>
              i.record.type === "request" &&
              i.record.request.status === "open" &&
              i.record.draft === undefined,
          ),
        "the request asked again",
      );
      const entries = await entriesOf(s.api, "r1");
      const migrate = migrateEntries(entries)[0] as MigrateEntry;
      const closed = entries.find(
        (e) => e.type === "close" && e.status === "withdrawn" && e.stamp < migrate.stamp,
      );
      const asked = entries.find((e) => e.type === "request" && e.stamp > migrate.stamp);
      check(closed && asked, `withdrawn, then asked again: ${json(entries.map((e) => e.type))}`);
    },
  },
  {
    name: "migration: undo is Restart from here at the step before it",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1, order.v2]);
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      await s.api.migrate(alice, "r1", { to: "Order" });
      const entries = await entriesOf(s.api, "r1");
      const migrate = migrateEntries(entries)[0] as MigrateEntry;
      const step = entries
        .filter((e): e is StepEntry => e.type === "step" && e.stamp < migrate.stamp)
        .pop() as StepEntry;
      const alt = await s.api.restartFrom(alice, "r1", { at: step.stamp, runId: "r1-undo" });
      check(alt.hash === hashOf(s.bundles), `the alternative runs version 1: ${json(alt)}`);
      await until(
        async () =>
          (await s.api.stateData(alice, "r1-undo")).some(
            (i) => i.record.type === "request" && i.record.state === "Fill",
          ),
        "the alternative's form in Fill",
      );
      const [root] = await s.api.instances(alice, "r1-undo");
      check(
        root.hash === hashOf(s.bundles) && root.variables.currency === undefined,
        `the alternative is the run before the migration: ${json(root)}`,
      );
      // Replay never re-runs a migration: a restore after it reads what the entry stored.
      const [migrated] = await s.api.instances(alice, "r1");
      check(migrated.variables.currency === "EUR", "the migrated run keeps its data");
    },
  },
  {
    name: "migration: an agent-written script applies only after a person approves it",
    replay: true,
    async run(host) {
      const renamed = orderLibrary({ version: 2, fill: "Collect" });
      const agent: Actor = { kind: "agent", id: "fixer" };
      const s = await orderSetup(
        host,
        [order.v1, renamed],
        {
          migrationAgent: async ({ problems }) => ({
            author: agent,
            instances: {
              root: { states: { Fill: "Collect" }, variables: { set: { fixed: true } } },
            },
            note: `fixes ${problems.length} problem(s)`,
          }),
        },
        grantsPolicy({ alice: ["*"], fixer: ["*"] }),
      );
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      const report = await s.api.dryRunMigration(alice, "r1", { to: hashOf(v2), agent: true });
      const proposal = report.proposal;
      check(!report.clean && proposal, `a script is proposed: ${json(report)}`);
      // The proposal applied by its own author, an agent, is refused: a person approves it.
      await refused(
        s.api.migrate(agent, "r1", { to: hashOf(v2), script: proposal }),
        "MigrationError",
      );
      const checked = await s.api.dryRunMigration(alice, "r1", {
        to: hashOf(v2),
        script: proposal,
      });
      check(checked.clean, `with the script, the dry run is clean: ${json(checked)}`);
      const applied = await s.api.migrate(alice, "r1", { to: hashOf(v2), script: proposal });
      check(applied.clean, `applied once a person approved: ${json(applied)}`);
      const [entry] = migrateEntries(await entriesOf(s.api, "r1"));
      check(
        entry?.script?.author.id === "fixer" && entry.actor.id === "alice",
        `the entry keeps the script and who approved it: ${json(entry)}`,
      );
      const [root] = await s.api.instances(alice, "r1");
      check(
        json(root.machine.path) === json(["Order", "Collect"]) && root.variables.fixed === true,
        `the script's changes: ${json(root)}`,
      );
    },
  },
  {
    name: "migration: refused without run.migrate, audited",
    replay: true,
    async run(host) {
      const s = await orderSetup(
        host,
        [order.v1, order.v2],
        {},
        grantsPolicy({
          alice: ["*"],
          bob: ["run.read"],
        }),
      );
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      await refused(s.api.dryRunMigration(bob, "r1", { to: "Order" }), "AccessDeniedError");
      await refused(s.api.migrate(bob, "r1", { to: "Order" }), "AccessDeniedError");
      check(
        s.audit.refused.filter((r) => r.act === "run.migrate").length === 2,
        `both refusals audited: ${json(s.audit.refused)}`,
      );
      // Served over webrun-rpc: the operations are engine API methods.
      const { ENGINE_API_METHODS } = await import("../debug/index.ts");
      check(
        ENGINE_API_METHODS.includes("migrate") && ENGINE_API_METHODS.includes("dryRunMigration"),
        "the migration operations are engine API methods",
      );
    },
  },
  {
    name: "migration: a run is migrated only at a quiet point",
    replay: true,
    async run(host) {
      const s = await orderSetup(host, [order.v1, order.v2]);
      const [v2] = s.versions;
      await s.api.publish(alice, v2);
      // A proposal held by a paused run is not quiet.
      await s.api.pause(alice, "r1");
      await s.api.answer(
        alice,
        "r1",
        { instance: "root", state: "Fill", key: "details" },
        accept({ amount: 3 }),
      );
      await until(
        async () => (await s.api.control(alice, "r1")).held.length > 0,
        "a held proposal",
      );
      const report = await s.api.dryRunMigration(alice, "r1", { to: "Order" });
      check(
        !report.clean && report.problems.some((p) => p.code === "busy"),
        `not quiet: ${json(report)}`,
      );
      await refused(s.api.migrate(alice, "r1", { to: "Order" }), "MigrationError");
      await s.api.continue(alice, "r1");
      await until(
        async () =>
          (await s.api.stateData(alice, "r1")).some(
            (i) => i.record.type === "request" && i.record.state === "Approve",
          ),
        "the approval",
      );
      const applied = await s.api.migrate(alice, "r1", { to: "Order" });
      check(
        applied.clean && json(applied.instances[0].path) === json(["Order", "Approve"]),
        `quiet again, it migrates: ${json(applied)}`,
      );
    },
  },
];
