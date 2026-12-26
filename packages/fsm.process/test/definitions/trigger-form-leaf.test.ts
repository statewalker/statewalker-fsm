// A trigger form leaf (a leaf with `asks`, a trigger in triggers/ and no handler): the engine opens
// its forms declaratively, as for a table leaf (core/instance.ts): `${}` texts, `defaults`, the
// reason of a revisit. A `reask` self-transition opts it into the re-ask once its forms are closed
// and its trigger proposed nothing.
// biome-ignore-all lint/suspicious/noTemplateCurlyInString: the tests write CEL interpolations, not JavaScript templates
import { describe, expect, it } from "vitest";
import type { AccessPolicy } from "../../src/core/index.ts";
import { validateLibrary } from "../../src/definitions/index.ts";
import { engineFor, until, user } from "../helpers.ts";

const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const everyone: AccessPolicy = { can: () => true, hasRole: () => false };
const at = { instance: "root", state: "Name", key: "ask" };

const ASK = {
  kind: "questions",
  message: "Name the ${params.thing}.",
  schema: {
    type: "object",
    properties: {
      name: { type: "string", description: "Its name, now ${params.current}." },
      note: { type: "string" },
    },
    required: ["name"],
  },
  defaults: { name: "params.current" },
};

/** A trigger: a decline gives up, a blank name re-asks with a reason (or proposes nothing). */
const trigger = (blank: string) => `import { observe } from "@statewalker/fsm.process/triggers";
export const Name = observe({ watch: ["form:ask"] }, (d) => {
  const r = d.get("form:ask");
  if (r?.status === "declined") return "gaveUp";
  if (r?.status !== "answered") return undefined;
  const name = String(r.answer?.value?.name ?? "").trim();
  if (!name) return ${blank};
  return { event: "named", assign: { name } };
});
`;

function filesOf(options: { blank: string; transitions: string[][]; state?: object }) {
  return {
    "P/process.json": json({
      name: "P",
      version: 1,
      description: "Name it.",
      parameters: {
        type: "object",
        properties: {
          thing: { type: "string", default: "cat" },
          current: { type: "string", default: "Tom" },
        },
      },
    }),
    "P/process.fsm.json": json({
      key: "P",
      description: "Name it.",
      outcome: "Named.",
      transitions: [["", "*", "Name"], ...options.transitions],
      states: [
        {
          key: "Name",
          description: "A person names it.",
          outcome: "name is set.",
          outputs: { variables: [{ name: "name", required: false, schema: { type: "string" } }] },
          asks: { ask: ASK },
          events: {
            named: "Named.",
            gaveUp: "Declined.",
            invalid: "A blank name.",
            reask: "Asked again.",
          },
          ...(options.state ?? {}),
        },
      ],
    }),
    "P/triggers/name.ts": trigger(options.blank),
  };
}

async function start(files: Record<string, string>) {
  const { engine, hash, steps } = await engineFor(files, { policy: everyone });
  const run = await engine.start({
    process: hash,
    actor: user,
    runId: "r1",
    parameters: { thing: "cat", current: "Tom" },
  });
  const data = engine.data("r1");
  if (!data) throw new Error("no run data");
  const open = () =>
    data.list().find((i) => i.record.type === "request" && i.record.request.status === "open");
  return { run, data, open, steps };
}

describe("a trigger form leaf", () => {
  it("opens its form with ${} texts and defaults; its trigger decides", async () => {
    const files = filesOf({
      blank: '{ event: "invalid", facts: { reason: "Give a name that is not blank." } }',
      transitions: [
        ["Name", "named", ""],
        ["Name", "gaveUp", ""],
        ["Name", "invalid", "Name"],
      ],
      state: { events: { named: "Named.", gaveUp: "Declined.", invalid: "A blank name." } },
    });
    const { run, data, open, steps } = await start(files);
    await until(() => !!open());
    const first = open()?.record;
    expect(first).toMatchObject({ visit: 1, request: { message: "Name the cat." } });
    const request = (first as { request: Record<string, unknown> }).request;
    expect(JSON.stringify(request)).toContain("Its name, now Tom.");
    expect(request.default).toEqual({ name: "Tom" });
    // A blank answer: the trigger's own self-loop; the revisit's form names its reason.
    await data.answer(at, { action: "accept", value: { name: " " } }, user);
    await until(() => open()?.record.visit === 2);
    expect(open()?.record).toMatchObject({
      visit: 2,
      request: { message: "Name the cat.\n\nGive a name that is not blank." },
    });
    await data.answer(at, { action: "accept", value: { name: "Ada" } }, user);
    expect(await run.finished).toEqual({ status: "completed", event: "named" });
    expect(steps.map((s) => s.event)).toEqual(["invalid", "named"]);
  });

  it("is asked again by the engine when it declares a reask self-transition", async () => {
    const files = filesOf({
      blank: "undefined",
      transitions: [
        ["Name", "named", ""],
        ["Name", "gaveUp", ""],
        ["Name", "reask", "Name"],
      ],
      state: { events: { named: "Named.", gaveUp: "Declined.", reask: "Asked again." } },
    });
    const { run, data, open, steps } = await start(files);
    await until(() => !!open());
    await data.answer(at, { action: "accept", value: { name: "" } }, user);
    await until(() => open()?.record.visit === 2);
    expect(open()?.record).toMatchObject({
      visit: 2,
      request: { message: "Name the cat.\n\nThe answer was not accepted." },
    });
    expect(steps.map((s) => [s.event, s.facts?.reason, s.facts?.round])).toEqual([
      ["reask", "The answer was not accepted.", 2],
    ]);
    await data.answer(at, { action: "accept", value: { name: "Ada" } }, user);
    expect(await run.finished).toEqual({ status: "completed", event: "named" });
    // The counter is reset by the event that leaves.
    expect(run.snapshot()[0].variables).toMatchObject({ name: "Ada", Name_rounds: 0 });
  });

  it("without the reask transition just waits when its trigger proposes nothing", async () => {
    const files = filesOf({
      blank: "undefined",
      transitions: [
        ["Name", "named", ""],
        ["Name", "gaveUp", ""],
      ],
      state: { events: { named: "Named.", gaveUp: "Declined." } },
    });
    const { run, data, open, steps } = await start(files);
    await until(() => !!open());
    await data.answer(at, { action: "accept", value: { name: "" } }, user);
    await new Promise((r) => setTimeout(r, 50));
    expect(steps).toEqual([]);
    expect(run.snapshot()[0]).toMatchObject({ status: "running" });
  });
});

describe("validating trigger form leaves", () => {
  const issues = (files: Record<string, string>) =>
    validateLibrary(files).issues.map(
      (i) => `${i.severity} ${i.rule} ${i.path.join("/")}: ${i.message}`,
    );

  it("checks their entry (E1) and asks no outputs of a form leaf (P4)", () => {
    const good = filesOf({
      blank: "undefined",
      transitions: [
        ["Name", "named", ""],
        ["Name", "gaveUp", ""],
        ["Name", "reask", "Name"],
      ],
      state: {
        outputs: undefined,
        events: { named: "Named.", gaveUp: "Declined.", reask: "Asked again." },
      },
    });
    expect(issues(good).filter((i) => i.startsWith("error"))).toEqual([]);
    // A handler that opens the form itself needs no dummy output either.
    const handled = {
      ...good,
      "P/handlers/main/name.ts": 'export function Name(ctx) {\n  ctx.form("ask");\n}\n',
    };
    expect(issues(handled).filter((i) => i.includes(" P4 "))).toEqual([]);
    const bad = filesOf({
      blank: "undefined",
      transitions: [
        ["Name", "named", ""],
        ["Name", "gaveUp", ""],
      ],
      state: {
        events: { named: "Named.", gaveUp: "Declined." },
        asks: { ask: { ...ASK, message: "Name the ${params.thng}." } },
      },
    });
    expect(issues(bad).filter((i) => i.startsWith("error"))).toEqual([
      expect.stringMatching(/^error E1 P\/Name\/asks\.ask\.message: .*thng/),
    ]);
  });

  it("refuses a composite that declares forms nothing opens", () => {
    const files = filesOf({
      blank: "undefined",
      transitions: [
        ["Name", "named", ""],
        ["Name", "gaveUp", ""],
      ],
      state: { events: { named: "Named.", gaveUp: "Declined." } },
    });
    const chart = JSON.parse(files["P/process.fsm.json"]);
    chart.states = [
      {
        key: "Group",
        description: "A group.",
        outcome: "Done.",
        asks: { ask: ASK },
        transitions: chart.transitions,
        states: chart.states,
        events: { named: "Named.", gaveUp: "Declined." },
      },
    ];
    chart.transitions = [
      ["", "*", "Group"],
      ["Group", "named", ""],
      ["Group", "gaveUp", ""],
    ];
    const out = issues({ ...files, "P/process.fsm.json": json(chart) });
    expect(out.filter((i) => i.includes("Group") && i.startsWith("error"))).toEqual([
      expect.stringMatching(/^error H1 P\/Group: .*declares forms.*no handler/),
    ]);
  });
});
