// Explorer scenarios: the process library, Start forms, the runs and one run, projected from the
// engine API as A2UI surfaces for one actor per connection (statewalker/statewalker-root#667).

import type { Actor } from "../core/index.ts";
import { createExplorer, type Explorer } from "../explorer/index.ts";
import { ClientStub, type RunOutcome } from "../view-objects/index.ts";
import { alice, apiSetup, bob, grantsPolicy, until } from "./api-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** `Greeting` takes parameters of every kind a Start form shows and asks for an approval. */
export function greetingLibrary(): Record<string, string> {
  return {
    "Greeting/process.json": file({
      name: "Greeting",
      version: 1,
      description: "Greet someone, once approved.",
      parameters: {
        type: "object",
        properties: {
          name: { type: "string", title: "Name", minLength: 1 },
          times: { type: "integer", title: "Times", minimum: 1, maximum: 5 },
          loud: { type: "boolean", title: "Loud" },
          tone: { type: "string", title: "Tone", enum: ["warm", "dry"] },
        },
        required: ["name", "times"],
      },
    }),
    "Greeting/process.fsm.json": file({
      key: "Greeting",
      description: "Greet someone.",
      outcome: "Someone was greeted.",
      transitions: [
        ["", "*", "Approve"],
        ["Approve", "approve", "Greet"],
        ["Approve", "reject", ""],
        ["Approve", "declined", ""],
        ["Greet", "done", ""],
      ],
      states: [
        {
          key: "Approve",
          description: "Approve the greeting.",
          outcome: "Decided.",
          events: { approve: "Approved.", reject: "Rejected.", declined: "Turned down." },
          outputs: { variables: [{ name: "decision", description: "What was decided." }] },
          asks: { ok: { kind: "approval", message: "Greet them?" } },
        },
        {
          key: "Greet",
          description: "Say hello.",
          outcome: "Greeted.",
          events: { done: "Said." },
        },
      ],
    }),
    "Greeting/handlers/main/greeting.ts": [
      `export function Approve(ctx: any) {`,
      `  ctx.form("ok");`,
      `}`,
      ``,
    ].join("\n"),
    "Greeting/triggers/greeting.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Approve = observe({ watch: ["form:ok"] }, (d) => {`,
      `  const r: any = d.get("form:ok");`,
      `  const event =`,
      `    r?.status === "answered"`,
      `      ? r.answer.value.decision`,
      `      : r?.status === "declined"`,
      `        ? "declined"`,
      `        : undefined;`,
      `  return event && { event, assign: { decision: event } };`,
      `});`,
      `export const Greet = observe({ watch: [] }, () => "done");`,
      ``,
    ].join("\n"),
  };
}

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));
/**
 * Waits for a moment: a turn at first, then 5 ms. A wait counted in turns alone lasts what the
 * runtime makes of them (about 50 ms in workerd for 2,000), shorter than the explorer's spacing
 * of its refreshes (`refreshMs`, statewalker-fsm#250).
 */
const pause = (i: number) => (i < 20 ? tick() : new Promise((resolve) => setTimeout(resolve, 5)));

type Session = {
  client: ClientStub;
  problems: string[];
  /** A surface's data model once it is shown with its version. */
  model(surface: string): Promise<Row>;
  /** Waits until `ready(model)` holds on a surface. */
  until(surface: string, ready: (model: Row) => boolean, what: string): Promise<Row>;
  run(surface: string, name: string, context?: Record<string, unknown>): Promise<RunOutcome>;
  close(): void;
};

/** An explorer client of `actor` over a fresh MessageChannel, frames checked by the host. */
async function open(host: ScenarioHost, explorer: Explorer, actor: Actor): Promise<Session> {
  const { port1, port2 } = new MessageChannel();
  const problems: string[] = [];
  const client = new ClientStub(`${actor.id}-explorer`);
  client.onFrame((direction, frame) => {
    const problem = host.checkFrame?.(direction, frame);
    if (problem) problems.push(problem);
  });
  const stop = explorer.connect(actor, port1);
  client.connect(port2);
  const shown = (surface: string) =>
    client.surfaceIds().includes(surface) && client.version(surface) !== undefined;
  const session: Session = {
    client,
    problems,
    async model(surface) {
      for (let i = 0; i < 1000 && !shown(surface); i++) await tick();
      check(shown(surface), `the explorer shows ${surface}: ${json(client.surfaceIds())}`);
      return client.model(surface) as Row;
    },
    async until(surface, ready, what) {
      await session.model(surface);
      for (let i = 0; i < 2000; i++) {
        const model = client.model(surface) as Row;
        if (shown(surface) && ready(model)) return model;
        await pause(i);
      }
      throw new Error(`timed out waiting for ${what}: ${json(client.model(surface))}`);
    },
    async run(surface, name, context = {}) {
      await session.model(surface);
      // Only the Start form's submit carries the version it was filled on: the other actions act
      // on projections the engine refreshes under them, so they carry none (see explorer.ts).
      const base = name === "start" ? { base: client.version(surface) ?? 0 } : {};
      return client.run(surface, {
        name,
        context: { ...base, ...context },
      });
    },
    close() {
      stop();
      client.close();
      port1.close();
      port2.close();
    },
  };
  return session;
}

// biome-ignore lint/suspicious/noExplicitAny: surfaces' data models, read loosely by the checks
type Row = Record<string, any>;
const rows = (model: Row, key: string) => (model[key] ?? []) as Row[];

export const explorerScenarios: Scenario[] = [
  {
    name: "engine API: a process's definition by name, and by a hash a run pinned",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read"] });
      const { api, bundles } = await apiSetup(host, greetingLibrary(), policy);
      await api.publish(alice, bundles);
      const def = await api.definition(alice, "Greeting");
      check(
        def.name === "Greeting" &&
          def.hash === bundles[0].manifest.hash &&
          def.description === "Greet someone, once approved." &&
          json(Object.keys(def.parameters?.properties ?? {})) ===
            json(["name", "times", "loud", "tone"]) &&
          def.chart.key === "Greeting",
        `the definition: ${json(def)}`,
      );
      let refused = "";
      await api.definition(bob, "Greeting").catch((e: Error) => {
        refused = e.name;
      });
      check(refused === "AccessDeniedError", `bob may not start Greeting: ${refused}`);
      await api.start(alice, {
        process: "Greeting",
        runId: "g1",
        parameters: { name: "Ada", times: 1 },
      });
      const pinned = await api.definition(bob, def.hash, { run: "g1" });
      check(pinned.hash === def.hash, "a reader of the run reads its processes' definitions");
      refused = "";
      await api.definition(bob, "0".repeat(64), { run: "g1" }).catch((e: Error) => {
        refused = e.name;
      });
      check(refused === "RangeError", `a hash the run did not pin is refused: ${refused}`);
      await api.terminate(alice, "g1");
    },
  },
  {
    name: "explorer: the library lists the processes the actor may start",
    replay: false,
    // Not in the replay mode: it lists the library and starts no run.
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read"] });
      const { api, bundles, engine } = await apiSetup(host, greetingLibrary(), policy);
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine });
      const a = await open(host, explorer, alice);
      const b = await open(host, explorer, bob);
      try {
        const lib = await a.until(
          "library",
          (m) => rows(m, "processes").length > 0,
          "alice's library",
        );
        check(
          json(rows(lib, "processes").map((p) => [p.name, p.description, p.version])) ===
            json([["Greeting", "Greet someone, once approved.", 1]]),
          `alice's library: ${json(lib)}`,
        );
        const none = await b.model("library");
        check(rows(none as Row, "processes").length === 0, `bob's: ${json(none)}`);
        for (const s of [a, b]) check(!s.problems.length, `frames: ${s.problems.join("\n")}`);
      } finally {
        a.close();
        b.close();
        await explorer.close();
      }
    },
  },
  {
    name: "explorer: choosing the process already on the Start form keeps what was typed",
    replay: false, // starts no run
    async run(host) {
      const { api, bundles, engine } = await apiSetup(host, greetingLibrary());
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine });
      const a = await open(host, explorer, alice);
      try {
        await a.until("library", (m) => rows(m, "processes").length > 0, "the library");
        check((await a.run("library", "choose", { process: "Greeting" })).accepted, "choose");
        await a.model("start");
        const w = await a.client.write("start", "/draft/name", "Ada");
        check(w.accepted, `write: ${json(w)}`);
        const version = a.client.version("start");
        // A second click on the same process (after a refused submit, say) while the person types
        check((await a.run("library", "choose", { process: "Greeting" })).accepted, "again");
        for (let i = 0; i < 50; i++) await new Promise((r) => setTimeout(r, 0));
        const draft = (a.client.model("start") as { draft?: Record<string, unknown> }).draft;
        check(draft?.name === "Ada", `the draft is kept: ${json(a.client.model("start"))}`);
        check(a.client.version("start") === version, "the form is not replaced");
        check(!a.problems.length, `frames: ${a.problems.join("\n")}`);
      } finally {
        a.close();
        await explorer.close();
      }
    },
  },
  {
    name: "explorer: a Start form from the parameter schema starts a run and opens it",
    replay: true,
    async run(host) {
      const { api, bundles, engine } = await apiSetup(host, greetingLibrary());
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine });
      const a = await open(host, explorer, alice);
      try {
        await a.until("library", (m) => rows(m, "processes").length > 0, "the library");
        const chosen = await a.run("library", "choose", { process: "Greeting" });
        check(chosen.accepted, `choose: ${json(chosen)}`);
        const form = await a.model("start");
        const types = Object.fromEntries(
          (a.client.surface("start")?.components ?? []).map((c) => [c.id, c.component]),
        );
        check(
          types.input_name === "TextField" &&
            types.input_times === "TextField" &&
            types.input_loud === "CheckBox" &&
            types.input_tone === "ChoicePicker",
          `an input per parameter: ${json(types)}`,
        );
        check((form.process as Row).name === "Greeting", `the form's process: ${json(form)}`);

        // an empty form is refused to its runner, and starts nothing
        const empty = await a.run("start", "start");
        check(
          !empty.accepted && "refusal" in empty && empty.refusal === "invalid",
          `empty: ${json(empty)}`,
        );
        check((await api.runs(alice)).length === 0, "nothing started");

        for (const [path, value] of [
          ["/draft/name", "Ada"],
          ["/draft/times", "2"],
          ["/draft/loud", true],
          ["/draft/tone", ["dry"]],
        ] as const) {
          const w = await a.client.write("start", path, value);
          check(w.accepted, `write ${path}: ${json(w)}`);
        }
        const started = await a.run("start", "start");
        check(started.accepted, `start: ${json(started)}`);
        const runs = await api.runs(alice);
        check(runs.length === 1 && runs[0].process === "Greeting", `one run: ${json(runs)}`);
        const view = await a.until(
          "run",
          (m) => (m.run as Row | undefined)?.run === runs[0].run,
          "the run view",
        );
        const variables = (await api.instances(alice, runs[0].run))[0].variables;
        check(
          json(variables) === json({ name: "Ada", times: 2, loud: true, tone: "dry" }),
          `the parameters, typed: ${json(variables)}`,
        );
        check((view.run as Row).status === "running", `the opened run: ${json(view)}`);
        check(!a.problems.length, `frames: ${a.problems.join("\n")}`);
        await api.terminate(alice, runs[0].run);
      } finally {
        a.close();
        await explorer.close();
      }
    },
  },
  {
    name: "explorer: runs show their status and open requests, and follow the engine",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["process.start"] });
      const { api, bundles, engine } = await apiSetup(host, greetingLibrary(), policy);
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine });
      const a = await open(host, explorer, alice);
      const b = await open(host, explorer, bob);
      try {
        await api.start(alice, {
          process: "Greeting",
          runId: "g1",
          parameters: { name: "Ada", times: 1 },
        });
        const waiting = await a.until(
          "runs",
          (m) => rows(rows(m, "runs")[0] ?? {}, "requests").length === 1,
          "the open request",
        );
        const run = rows(waiting, "runs")[0];
        check(
          run.run === "g1" && run.status === "running" && run.process === "Greeting",
          `the run: ${json(run)}`,
        );
        check(
          json(rows(run, "requests").map((r) => [r.instance, r.state, r.key, r.message])) ===
            json([["root", "Approve", "ok", "Greet them?"]]),
          `its open request: ${json(run)}`,
        );
        check(rows((await b.model("runs")) as Row, "runs").length === 0, "bob may not read it");

        const item = (await api.stateData(alice, "g1")).find((i) => i.record.type === "request");
        check(item, "the request is live");
        await api.answer(
          alice,
          "g1",
          { instance: item.instance, state: item.record.state, key: item.record.key },
          { action: "accept", value: { decision: "approve" } },
        );
        await until(async () => (await api.run(alice, "g1")).status === "completed", "the end");
        const done = await a.until(
          "runs",
          (m) => rows(m, "runs")[0]?.status === "completed",
          "the completed run",
        );
        check(
          rows(rows(done, "runs")[0], "requests").length === 0,
          `no open request: ${json(done)}`,
        );
      } finally {
        a.close();
        b.close();
        await explorer.close();
      }
    },
  },
  {
    name: "explorer: runs are listed newest first a page at a time; more adds the next page",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["process.start"] });
      const { api, bundles, engine, clock } = await apiSetup(host, greetingLibrary(), policy);
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine, runsPage: 2 });
      const start = async (runId: string) => {
        clock.advance(1000);
        await api.start(alice, {
          process: "Greeting",
          runId,
          parameters: { name: runId, times: 1 },
        });
      };
      for (const runId of ["p1", "p2", "p3", "p4", "p5"]) await start(runId);
      const a = await open(host, explorer, alice);
      const b = await open(host, explorer, bob);
      const ids = (m: Row) => rows(m, "runs").map((r) => r.run);
      try {
        // `page` is written before `runs`: wait on both, never on one alone.
        const first = await a.until(
          "runs",
          (m) => m.page?.total === 5 && rows(m, "runs").length === 2,
          "the first page",
        );
        check(
          json(ids(first)) === json(["p5", "p4"]) && typeof first.page.next === "string",
          `the newest page: ${json(first)}`,
        );
        check((await a.run("runs", "more", { cursor: first.page.next })).accepted, "more");
        const second = await a.until("runs", (m) => rows(m, "runs").length === 4, "a page more");
        check(json(ids(second)) === json(["p5", "p4", "p3", "p2"]), `two pages: ${json(second)}`);
        check((await a.run("runs", "more", { cursor: second.page.next })).accepted, "more");
        const all = await a.until("runs", (m) => rows(m, "runs").length === 5, "every run");
        check(all.page.total === 5 && all.page.next === undefined, `the end: ${json(all.page)}`);
        // A new run comes in at the top; the rows already added stay.
        await start("p6");
        const grown = await a.until(
          "runs",
          (m) => m.page?.total === 6 && rows(m, "runs")[0]?.run === "p6",
          "the new run",
        );
        check(
          json(ids(grown)) === json(["p6", "p5", "p4", "p3", "p2", "p1"]),
          `the new run on top, the rest kept: ${json(ids(grown))}`,
        );
        const refused = await a.run("runs", "more", { cursor: 7 });
        check(!refused.accepted, `a cursor must be a string: ${json(refused)}`);
        const none = await b.model("runs");
        check(
          rows(none, "runs").length === 0 && none.page?.total === 0,
          `bob reads none: ${json(none)}`,
        );
        check(!a.problems.length && !b.problems.length, json([a.problems, b.problems]));
      } finally {
        a.close();
        b.close();
        await explorer.close();
      }
    },
  },
  {
    name: "explorer: one run shows its instances, active states, open requests and charts",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read"] });
      const { api, bundles, engine } = await apiSetup(host, greetingLibrary(), policy);
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine });
      const a = await open(host, explorer, alice);
      const b = await open(host, explorer, bob);
      try {
        await api.start(alice, {
          process: "Greeting",
          runId: "g1",
          parameters: { name: "Ada", times: 1 },
        });
        await a.until("runs", (m) => rows(m, "runs").length === 1, "the run listed");
        const opened = await a.run("runs", "open", { run: "g1" });
        check(opened.accepted, `open: ${json(opened)}`);
        check((await b.run("runs", "open", { run: "g1" })).accepted, "bob opens it too");
        await b.until("run", (m) => (m.run as Row | undefined)?.run === "g1", "bob's run view");
        const view = await a.until(
          "run",
          (m) => rows(m, "requests").length === 1,
          "the run's open request",
        );
        const [root] = rows(view, "instances");
        check(
          root.instance === "root" &&
            json(root.path) === json(["Greeting", "Approve"]) &&
            root.status === "running",
          `the root instance: ${json(view.instances)}`,
        );
        const hash = bundles[0].manifest.hash;
        const chart = (view.charts as Record<string, Row>)[hash];
        check(
          chart?.key === "Greeting",
          `the root's chart: ${json(Object.keys(view.charts ?? {}))}`,
        );
        const opener = await a.run("runs", "open", { run: "nope" });
        check(!opener.accepted, `an unknown run is refused: ${json(opener)}`);
        const refused = await b.run("run", "cancel", { run: "g1" });
        check(
          !refused.accepted && "detail" in refused && /may not run\.cancel/.test(refused.detail),
          `bob may not cancel it: ${json(refused)}`,
        );
        check((await api.run(alice, "g1")).live, "the refused cancel left the run live");
        const other = await a.run("run", "cancel", { run: "g2" });
        check(
          !other.accepted && "detail" in other && /run shown is g1/.test(other.detail),
          `a cancel naming another run than the one shown is refused: ${json(other)}`,
        );
        check((await api.run(alice, "g1")).live, "the run shown is still live");
        const cancelled = await a.run("run", "cancel", { run: "g1" });
        check(cancelled.accepted, `cancel: ${json(cancelled)}`);
        await a.until("run", (m) => (m.run as Row).status === "cancelled", "the cancelled run");
        await until(async () => !(await api.run(alice, "g1")).live, "the run's end");
        check(!a.problems.length, `frames: ${a.problems.join("\n")}`);
      } finally {
        a.close();
        b.close();
        await explorer.close();
      }
    },
  },
  {
    name: "explorer: terminates the run shown, refused to an actor without run.terminate",
    replay: true,
    async run(host) {
      const policy = grantsPolicy({ alice: ["*"], bob: ["run.read"] });
      const { api, bundles, engine } = await apiSetup(host, greetingLibrary(), policy);
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine });
      const a = await open(host, explorer, alice);
      const b = await open(host, explorer, bob);
      try {
        await api.start(alice, {
          process: "Greeting",
          runId: "g1",
          parameters: { name: "Ada", times: 1 },
        });
        await a.until("runs", (m) => rows(m, "runs").length === 1, "the run listed");
        check((await a.run("runs", "open", { run: "g1" })).accepted, "alice opens it");
        check((await b.run("runs", "open", { run: "g1" })).accepted, "bob opens it");
        await b.until("run", (m) => (m.run as Row | undefined)?.run === "g1", "bob's run view");
        const refused = await b.run("run", "terminate", { run: "g1" });
        check(
          !refused.accepted && "detail" in refused && /may not run\.terminate/.test(refused.detail),
          `bob may not terminate it: ${json(refused)}`,
        );
        check((await api.run(alice, "g1")).live, "the refused terminate left the run live");
        const other = await a.run("run", "terminate", { run: "g2" });
        check(
          !other.accepted && "detail" in other && /run shown is g1/.test(other.detail),
          `a terminate naming another run than the one shown is refused: ${json(other)}`,
        );
        const terminated = await a.run("run", "terminate", { run: "g1" });
        check(terminated.accepted, `terminate: ${json(terminated)}`);
        // The run's end first: a terminate's checkpoint takes the replay mode's reloads, longer
        // than a surface's wait of a few thousand ticks on workerd.
        await until(async () => !(await api.run(alice, "g1")).live, "the run's end");
        await a.until("run", (m) => (m.run as Row).status === "terminated", "the terminated run");
        check(!a.problems.length, `frames: ${a.problems.join("\n")}`);
      } finally {
        a.close();
        b.close();
        await explorer.close();
      }
    },
  },
  {
    name: "explorer: navigation actions carry no base, so the engine's refreshes never refuse them",
    replay: true,
    async run(host) {
      const { api, bundles, engine } = await apiSetup(host, greetingLibrary());
      await api.publish(alice, bundles);
      const explorer = createExplorer({ api, engine });
      const a = await open(host, explorer, alice);
      try {
        await api.start(alice, {
          process: "Greeting",
          runId: "g1",
          parameters: { name: "A", times: 1 },
        });
        await a.until("runs", (m) => rows(m, "runs").length === 1, "the first run listed");
        const seen = a.client.version("runs") ?? 0;
        // the engine refreshes the list after the client read it
        await api.start(alice, {
          process: "Greeting",
          runId: "g2",
          parameters: { name: "B", times: 1 },
        });
        // (the version travels in its own frame, after the data)
        await a.until(
          "runs",
          (m) => rows(m, "runs").length === 2 && (a.client.version("runs") ?? 0) > seen,
          "the second run listed, a newer version",
        );
        // with the version seen before, an action is refused stale: why navigation sends none
        const based = await a.client.run("runs", {
          name: "open",
          context: { base: seen, run: "g1" },
        });
        check(
          !based.accepted && "refusal" in based && based.refusal === "stale",
          `based: ${json(based)}`,
        );
        const opened = await a.run("runs", "open", { run: "g1" });
        check(opened.accepted, `open without a base: ${json(opened)}`);
        await a.until("run", (m) => (m.run as Row | undefined)?.run === "g1", "g1 shown");
        const chosen = await a.run("library", "choose", { process: "Greeting" });
        check(chosen.accepted, `choose without a base: ${json(chosen)}`);
        await api.terminate(alice, "g1");
        await api.terminate(alice, "g2");
      } finally {
        a.close();
        await explorer.close();
      }
    },
  },
];
