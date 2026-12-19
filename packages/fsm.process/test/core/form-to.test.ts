// statewalker/statewalker-fsm#433 (option A, "strict"): `ctx.form(id, { to: actor })` addresses a
// form to one actor, an earlier form's `answeredBy`. Only that actor may answer, and only while it
// still passes the ask's own kinds and roles: once it has left the role nobody can answer, and the
// form stays open until its deadline or until the process withdraws it.
import type { ClientStub } from "@statewalker/webrun-views";
import { afterEach, describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { decodeForms, formToProblem } from "../../src/core/forms.ts";
import type { AccessPolicy, Actor, EngineEvents, StateDataRecord } from "../../src/core/index.ts";
import { ACTOR_KINDS } from "../../src/definitions/index.ts";
import { createHistory, type History, type HistoryEntry } from "../../src/history/index.ts";
import { createStateViews, type StateViews } from "../../src/hitl/index.ts";
import { requestSurfaces } from "../../src/views/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";
import { type Connected, connect, eventually } from "../hitl/support.ts";

const bob: Actor = { kind: "person", id: "bob", name: "Bob" };
const ann: Actor = { kind: "person", id: "ann" };

/** Who holds which role; a test changes it to take a role away. */
function rolesPolicy() {
  const roles = new Map<string, Set<string>>([
    ["bob", new Set(["engineer"])],
    ["ann", new Set(["engineer"])],
  ]);
  const policy: AccessPolicy = {
    can: () => true,
    hasRole: (actor, role) => roles.get(actor.id)?.has(role) ?? false,
  };
  return { roles, policy };
}

/**
 * Ack asks an engineer to take the ticket; its trigger binds who acknowledged (`answeredBy`) to
 * the variable `engineer`. Fix opens `fix` with `fixCall` (by default, to that engineer).
 */
function ticketLibrary(
  fixCall = `ctx.form("fix", { to: ctx.variables.engineer });`,
  fixAsk: Record<string, unknown> = { addressee: { kinds: ["person"], roles: ["engineer"] } },
) {
  return library(
    [
      {
        key: "Ack",
        events: { acked: "Someone took it." },
        outputs: { variables: [{ name: "engineer" }] },
        asks: {
          ack: { kind: "approval", message: "Take it?", addressee: { roles: ["engineer"] } },
        },
      },
      {
        key: "Fix",
        events: { done: "Fixed." },
        outputs: { variables: [{ name: "fixedBy", required: false }] },
        asks: { fix: { kind: "approval", message: "Fixed?", ...fixAsk } },
      },
    ],
    [
      ["", "*", "Ack"],
      ["Ack", "acked", "Fix"],
      ["Fix", "done", ""],
    ],
    {
      "handlers/main/ticket.ts": [
        `export function Ack(ctx: any) {`,
        `  ctx.form("ack");`,
        `}`,
        `export function Fix(ctx: any) {`,
        `  ${fixCall}`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/ticket.ts": [
        `export const Ack = { watch: ["form:ack"], observe: (d: any) => {`,
        `  const f = d.get("form:ack");`,
        `  return f?.status === "answered" ? { event: "acked", assign: { engineer: f.answeredBy } } : undefined;`,
        `} };`,
        `export const Fix = { watch: ["form:fix"], observe: (d: any) => {`,
        `  const f = d.get("form:fix");`,
        `  return f?.status === "answered" ? { event: "done", assign: { fixedBy: f.answeredBy.id } } : undefined;`,
        `} };`,
        ``,
      ].join("\n"),
    },
  );
}

const at = (state: string, key: string) => ({ instance: "root", state, key });
const approve = { action: "accept" as const, value: { decision: "approve" } };

async function setup(files = ticketLibrary(), policy = rolesPolicy().policy) {
  let history: History | undefined;
  const env = await engineFor(files, {
    policy,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs() });
      return [history.extension];
    },
  });
  const logs: EngineEvents["log"][] = [];
  const opened = new Set<string>();
  const listen = (engine: typeof env.engine) => {
    engine.bus.on("log", (e) => {
      logs.push(e);
    });
    engine.bus.on("state.data", (e) => {
      if (e.change === "opened") opened.add(`${e.record.state}/${e.record.key}`);
    });
  };
  listen(env.engine);
  const make = () => {
    const made = env.make();
    listen(made.engine);
    return made;
  };
  return { ...env, make, logs, opened, latest: () => history as History };
}

/** Starts r1 and has `by` acknowledge; resolves once Fix's form is open. */
async function toFix(env: Awaited<ReturnType<typeof setup>>, by: Actor = bob) {
  const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
  const data = env.engine.data("r1");
  if (!data) throw new Error("no run data");
  await until(() => data.list().some((i) => i.record.key === "ack"));
  expect(await data.answer(at("Ack", "ack"), approve, by)).toEqual({ accepted: true });
  await until(() => env.opened.has("Fix/fix"));
  return { run, data };
}

async function entries(history: History, run: string) {
  const all: HistoryEntry[] = [];
  for await (const entry of history.entries(run, "root")) all.push(entry);
  return all;
}

const fixRecord = (records: StateDataRecord[] | undefined) => records?.find((r) => r.key === "fix");

describe("ctx.form(id, { to }) (strict)", () => {
  it("a trigger binds an earlier form's answeredBy; the later handler addresses the form to it", async () => {
    const env = await setup();
    const { run } = await toFix(env);
    expect(run.snapshot()[0].variables.engineer).toEqual(bob);
    // The stored envelope: the ask's addressee, narrowed to the actor by kind and id (no name).
    const stored = fixRecord(run.snapshot()[0].stateData);
    expect(stored).toMatchObject({ type: "request", state: "Fix", key: "fix" });
    expect(stored?.type === "request" && stored.request.addressee).toEqual({
      kinds: ["person"],
      roles: ["engineer"],
      actors: [{ kind: "person", id: "bob" }],
    });
    // The history's opening entry holds the same envelope (restore folds it back).
    const opened = (await entries(env.latest(), "r1")).find(
      (e) => e.type === "request" && e.request.id === "fix",
    );
    expect(opened).toMatchObject({
      type: "request",
      state: "Fix",
      request: { addressee: { actors: [{ kind: "person", id: "bob" }] } },
    });
    expect(env.logs.filter((l) => /nobody can answer/.test(l.message))).toEqual([]);
  });

  it("the named actor answers; another holder of the role is refused not-writable", async () => {
    const env = await setup();
    const { run, data } = await toFix(env);
    expect(await data.mayAnswer(at("Fix", "fix"), ann)).toBe(false);
    expect(await data.mayAnswer(at("Fix", "fix"), bob)).toBe(true);
    // The name is not part of the identity: the same person without a name answers.
    expect(await data.mayAnswer(at("Fix", "fix"), { kind: "person", id: "bob" })).toBe(true);
    expect(await data.answer(at("Fix", "fix"), approve, ann)).toMatchObject({
      accepted: false,
      refusal: "not-writable",
    });
    expect(await data.answer(at("Fix", "fix"), approve, bob)).toEqual({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
    expect(run.snapshot()[0].variables.fixedBy).toBe("bob");
  });

  it("the named actor who left the role is refused: nobody can answer, the form stays open", async () => {
    const { roles, policy } = rolesPolicy();
    const env = await setup(ticketLibrary(), policy);
    const { data } = await toFix(env);
    roles.get("bob")?.delete("engineer");
    expect(await data.answer(at("Fix", "fix"), approve, bob)).toMatchObject({
      refusal: "not-writable",
    });
    expect(await data.answer(at("Fix", "fix"), approve, ann)).toMatchObject({
      refusal: "not-writable",
    });
    const record = data.list().find((i) => i.record.key === "fix")?.record;
    expect(record?.type === "request" && record.request.status).toBe("open");
    // An operator with run.change may still answer as someone (the debugger's `by`).
    expect(await data.answer(at("Fix", "fix"), approve, ann, { by: user })).toEqual({
      accepted: true,
    });
  });

  it("opened to an actor who already left the role: the engine logs that nobody can answer", async () => {
    const { roles, policy } = rolesPolicy();
    const env = await setup(ticketLibrary(), policy);
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    const data = env.engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().some((i) => i.record.key === "ack"));
    // Bob leaves the role between his acknowledgement and the opening of Fix.
    env.engine.bus.on("state.data", (e) => {
      if (e.change === "answered" && e.record.key === "ack") roles.get("bob")?.delete("engineer");
    });
    await data.answer(at("Ack", "ack"), approve, bob);
    await until(() => env.logs.some((l) => /nobody can answer/.test(l.message)));
    expect(env.logs.find((l) => /nobody can answer/.test(l.message))).toMatchObject({
      run: "r1",
      state: ["Fix"],
      data: { form: "fix", to: { kind: "person", id: "bob" } },
    });
    expect(run.snapshot()[0].stateData?.find((r) => r.key === "fix")).toBeDefined();
  });

  it("a resumed run opens the same form again and changes nothing", async () => {
    const env = await setup();
    await toFix(env);
    const before = await entries(env.latest(), "r1");
    const second = env.make();
    const resumed = await env.latest().resume("r1");
    const again = second.engine.data("r1");
    if (!again) throw new Error("no run data");
    const record = again.list().find((i) => i.record.key === "fix")?.record;
    expect(record?.type === "request" && record.request.addressee?.actors).toEqual([
      { kind: "person", id: "bob" },
    ]);
    const after = await entries(env.latest(), "r1");
    expect(after.filter((e) => e.type === "request")).toEqual(
      before.filter((e) => e.type === "request"),
    );
    expect(await again.answer(at("Fix", "fix"), approve, ann)).toMatchObject({
      refusal: "not-writable",
    });
    expect(await again.answer(at("Fix", "fix"), approve, bob)).toEqual({ accepted: true });
    expect(await resumed.finished).toEqual({ status: "completed", event: "done" });
  });

  it("a stored request without actors decodes and is answered as before", () => {
    const old = [
      {
        type: "request",
        state: "Fix",
        visit: 1,
        key: "fix",
        request: {
          id: "fix",
          kind: "approval",
          message: "Fixed?",
          schema: { type: "object", properties: {} },
          addressee: { roles: ["engineer"] },
          status: "open",
        },
      },
    ];
    expect(decodeForms(old)).toEqual(old);
  });

  it("to a deadline (or anything but an actor) fails the visit", async () => {
    for (const to of [`"deadline"`, `undefined`, `{ id: "bob" }`, `{ kind: "person" }`]) {
      const env = await setup(ticketLibrary(`ctx.form("fix", { to: ${to} });`));
      const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
      const data = env.engine.data("r1");
      if (!data) throw new Error("no run data");
      await until(() => data.list().some((i) => i.record.key === "ack"));
      await data.answer(at("Ack", "ack"), approve, bob);
      expect(await run.finished).toEqual({ status: "failed", event: "failed" });
      expect(env.steps.at(-1)?.facts).toMatchObject({ check: "ask" });
    }
  });

  it("to an actor of a kind the ask does not take fails the visit", async () => {
    const env = await setup(
      ticketLibrary(`ctx.form("fix", { to: { kind: "agent", id: "helper" } });`),
    );
    const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    const data = env.engine.data("r1");
    if (!data) throw new Error("no run data");
    await until(() => data.list().some((i) => i.record.key === "ack"));
    await data.answer(at("Ack", "ack"), approve, bob);
    expect(await run.finished).toEqual({ status: "failed", event: "failed" });
    expect(env.steps.at(-1)?.facts).toMatchObject({ check: "ask" });
  });

  it("to on an ask without roles: only that actor answers", async () => {
    const env = await setup(ticketLibrary(undefined, {}));
    const { run, data } = await toFix(env);
    expect(await data.answer(at("Fix", "fix"), approve, ann)).toMatchObject({
      refusal: "not-writable",
    });
    expect(await data.answer(at("Fix", "fix"), approve, bob)).toEqual({ accepted: true });
    expect(await run.finished).toEqual({ status: "completed", event: "done" });
  });
});

describe("ctx.form(id, { to }) in the state views", () => {
  const opened: Connected[] = [];
  afterEach(() => {
    for (const c of opened.splice(0)) c.close();
  });

  it("only the named actor's client may answer; the other engineer's is read-only", async () => {
    let views: StateViews | undefined;
    const env = await engineFor(ticketLibrary(), {
      policy: rolesPolicy().policy,
      extensions: () => {
        views = createStateViews({ surfaces: requestSurfaces });
        return [views.extension];
      },
    });
    const v = views as StateViews;
    await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
    const join = async (actor: Actor) => {
      const c = await connect(v, "r1", actor);
      opened.push(c);
      return c.client;
    };
    const b = await join(bob);
    const a = await join(ann);
    const surfaceOf = (client: ClientStub, key: string) =>
      client.surfaceIds().find((id) => id.endsWith(`/${key}`));
    await eventually(() => !!surfaceOf(b, "ack"), "ack");
    await b.write(surfaceOf(b, "ack") as string, "/answer", approve);
    await eventually(() => !!surfaceOf(a, "fix") && !!surfaceOf(b, "fix"), "fix");
    const fix = surfaceOf(a, "fix") as string;
    const readOnly = (client: ClientStub) =>
      client
        .surface(fix)
        ?.components.filter(
          (c) =>
            (c.metadata as { extensions?: { sw_views?: { readOnly?: boolean } } })?.extensions
              ?.sw_views?.readOnly,
        ).length;
    expect(readOnly(a)).toBeGreaterThan(0);
    expect(readOnly(b)).toBe(0);
    expect(await a.write(fix, "/answer", approve)).toMatchObject({ refusal: "not-writable" });
    expect(await b.write(fix, "/answer", approve)).toMatchObject({ accepted: true });
  });
});

describe("formToProblem's actor kinds (one definition, statewalker-fsm#442 review)", () => {
  const spec = {
    kind: "approval",
    message: "OK?",
    schema: { type: "object", properties: {} },
  } as never;
  it("takes every kind of ACTOR_KINDS, the one list Actor's kind is derived from", () => {
    expect([...ACTOR_KINDS]).toEqual(["person", "agent", "service", "autopilot"]);
    for (const kind of ACTOR_KINDS) {
      expect(formToProblem("ok", spec, { to: { kind, id: "x" } }, ACTOR_KINDS)).toBeUndefined();
    }
  });
  it("checks a to's kind against the list it is given, not a copy of its own", () => {
    const more = [...ACTOR_KINDS, "robot"];
    const to = { kind: "robot", id: "r1" } as never;
    expect(formToProblem("ok", spec, { to }, more)).toBeUndefined();
    expect(formToProblem("ok", spec, { to }, ACTOR_KINDS)).toContain("not an actor");
  });
});
