// The children of a spawn in the generated paths: each child's own ways are found, a child's end decides the
// parent's event, and what the children hand on is checked.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { readAhead } from "../../docs/from-description-to-run/formalize3/compiler/children.ts";
import { realPath } from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import { completeness } from "../../docs/from-description-to-run/formalize3/compiler/completeness.ts";
import type {
  Json,
  Model,
  Process,
} from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { compiled, dropCache, talkModel } from "./helpers.ts";

afterAll(dropCache);

const SRC = "the source";

/** A clerk checks two orders at once: each is accepted, fixed at most twice, or refused. */
function orders(): Model {
  const fact = (description: string) => ({ description, outcome: description, src: SRC });
  return {
    title: "Orders",
    roles: [
      { id: "clerk", kind: "person", description: "Checks.", starts: true, src: SRC },
      {
        id: "fixer",
        kind: "agent",
        description: "Fixes.",
        tier: "standard",
        effort: "low",
        src: SRC,
      },
    ],
    processes: [
      {
        name: "Orders",
        ...fact("The orders are checked."),
        cells: [{ name: "summary.md", kind: "file", description: "The orders." }],
        steps: [
          {
            id: "CheckAll",
            kind: "spawn",
            ...fact("Every order is checked."),
            spawn: {
              process: "Order",
              forEach: '["pears", "plums"]',
              itemKey: "item",
              parameters: { name: "item" },
              join: {
                event: "allAccepted",
                description: "Every order is accepted.",
                ends: ["accepted"],
              },
              missing: { event: "someRefused", description: "An order is not accepted." },
            },
            next: { allAccepted: "Summarise", someRefused: "refused" },
          },
          {
            id: "Summarise",
            kind: "write",
            ...fact("The summary holds every order's text."),
            files: [
              {
                path: "summary.md",
                content:
                  '# Summary\n\n${shared["orders/pears.md"]}\n${shared["orders/plums.md"]}\n',
              },
            ],
            event: "summarised",
            eventDescription: "The summary is written.",
            next: { summarised: "done" },
          },
        ],
        ends: [
          { event: "done", description: "Done.", src: SRC },
          { event: "refused", description: "Refused.", success: false, src: SRC },
        ],
      },
      {
        name: "Order",
        ...fact("One order is checked."),
        parameters: [
          {
            name: "name",
            schema: { type: "string" },
            example: "pears",
            description: "The order.",
            src: SRC,
          },
        ],
        cells: [
          {
            name: "text",
            kind: "var",
            schema: { type: "string", minLength: 1 },
            description: "Its text.",
          },
          {
            name: "state",
            kind: "var",
            schema: { type: "string", enum: ["good", "bad"] },
            description: "Its state.",
          },
          {
            name: "fixes",
            kind: "var",
            schema: { type: "integer" },
            description: "The fixes so far.",
          },
        ],
        loops: [
          {
            id: "fixes",
            step: "Look",
            event: "bad",
            bound: 2,
            exhausted: { event: "tooBad", description: "Fixed twice already." },
          },
        ],
        steps: [
          {
            id: "Fix",
            kind: "agent",
            role: "fixer",
            ...fact("The order's text and state are known."),
            reads: ["name"],
            writes: ["text", "state"],
            brief: "Write the order out and say its state.",
            outcomes: [
              {
                event: "fixed",
                description: "The fixer wrote it.",
                requires: ["text", "state"],
                example: { state: "good" },
              },
            ],
            next: { fixed: "Look" },
          },
          {
            id: "Look",
            kind: "decision",
            ...fact("The order is known to be good or bad."),
            reads: ["state"],
            branches: [
              {
                event: "good",
                description: "It is good.",
                when: 'vars.state == "good"',
                example: { state: "good" },
              },
              { event: "bad", description: "It is bad.", when: "true", example: { state: "bad" } },
            ],
            next: { good: "Publish", bad: "Fix", tooBad: "thrown" },
          },
          {
            id: "Publish",
            kind: "write",
            ...fact("The order's text is shared."),
            reads: ["text", "name"],
            files: [
              {
                path: "orders/${params.name}.md",
                shared: true,
                content: "Order ${params.name}: ${vars.text}",
              },
            ],
            event: "published",
            eventDescription: "The text is shared.",
            next: { published: "accepted" },
          },
        ],
        ends: [
          { event: "accepted", description: "Accepted.", src: SRC },
          { event: "thrown", description: "Thrown away.", success: false, src: SRC },
        ],
      },
    ],
  } as unknown as Model;
}

describe("what tells two states of a child apart", () => {
  const cell = (name: string) => ({
    name,
    kind: "var",
    schema: { type: "string" },
    description: name,
  });
  const p = {
    name: "Job",
    cells: ["verdict", "copied", "note", "log", "early"].map(cell),
    steps: [
      {
        id: "First",
        kind: "decision",
        branches: [{ event: "go", when: "true" }],
        next: { go: "Copy" },
      },
      {
        id: "Copy",
        kind: "decision",
        branches: [{ event: "copy", when: "true" }],
        next: { copy: "Judge" },
      },
      {
        id: "Judge",
        kind: "decision",
        branches: [{ event: "done", when: "true" }],
        next: { done: "done" },
      },
    ],
    ends: [{ event: "done" }],
  } as unknown as Process;
  const rules: Record<string, object[]> = {
    First: [{ event: "go", when: "vars.early == 'x'" }],
    Copy: [
      { event: "copy", when: "true", set: { copied: "vars.verdict", log: "vars.log + vars.note" } },
    ],
    Judge: [{ event: "done", when: "vars.copied == 'ok'", reason: "vars.note" }],
  };
  const tables = (_: string, step: string) => ({ says: { rules: rules[step] } });

  it("is what a rule ahead decides on, or is set from, and no text passed on", () => {
    expect([...readAhead(tables, p, "Judge").read]).toEqual(["copied"]);
    // what Copy sets anew does not matter before it
    expect([...readAhead(tables, p, "Copy").read]).toEqual(["verdict"]);
    expect([...readAhead(tables, p, "First").read].sort()).toEqual(["early", "verdict"]);
  });

  it("keeps a cell only some rules of an event set, and one a rule of no known move is set from", () => {
    const some = (copy: object[]) => (_: string, step: string) => ({
      says: { rules: step === "Copy" ? copy : rules[step] },
    });
    const partly = some([
      { event: "copy", when: "vars.note == ''" },
      { event: "copy", when: "true", set: { copied: "vars.verdict" } },
    ]);
    expect([...readAhead(partly, p, "Copy").read].sort()).toEqual(["copied", "note", "verdict"]);
    const unknown = some([{ event: "renamed", when: "true", set: { copied: "vars.verdict" } }]);
    expect([...readAhead(unknown, p, "Copy").read].sort()).toEqual(["copied", "verdict"]);
  });

  it("takes a list only its length is asked of by its length", () => {
    const sized = (when: string) => (_: string, step: string) => ({
      says: { rules: step === "Judge" ? [{ event: "done", when }] : rules[step] },
    });
    expect([...readAhead(sized("size(vars.copied) > 0"), p, "Judge").counted]).toEqual(["copied"]);
    const both = sized("size(vars.copied) > 0 && vars.copied != 'no'");
    expect([...readAhead(both, p, "Judge").counted]).toEqual([]);
  });

  it("is refused where the rules' text is missing: every value would count for nothing", () => {
    const bare = () => ({ rules: [() => true] });
    expect(() => readAhead(bare, p, "First")).toThrow(
      "Job/First: its rules came without their text",
    );
  });
});

describe("an example that fits one child only", () => {
  const strict = (text: string) => {
    const m = orders();
    const fix = m.processes[1].steps[0];
    fix.outcomes![0] = {
      ...fix.outcomes![0],
      example: { state: "good", text },
      check: "outputs.text.startsWith(params.name)",
      message: "Return the order's own text.",
    };
    return compiled(m);
  };
  const cover = (out: { read: (f: string) => { data: string[] } }) =>
    out.read("logs/compile.json").data.filter((d) => d.startsWith("COVER"));

  it("is named with the check that refuses it and the child, once for all it stops", async () => {
    const found = cover(await strict("pears: two boxes"));
    expect(found.filter((x) => x.includes("a path made for it stops"))).toHaveLength(1);
    expect(found[0]).toContain(
      "Fix's example for fixed is refused there by its own check: Return the order's own text.",
    );
    expect(found[0]).toContain("this child has name 'plums'");
    expect(found[0]).toContain("The same stops");
  });

  it("fits every child where it holds the parameter, on the rows made for one path too", async () => {
    const out = await strict("{{inputs.name}}: two boxes");
    expect(cover(out)).toEqual([]);
    expect(out.problems).toEqual([]);
  });
});

describe("a spawn's children", () => {
  it("give the parent the event their ends lead to", async () => {
    const out = await compiled(orders());
    expect(out.problems).toEqual([]);
    const refused = Object.values(out.paths).filter((p) => p.expect === "refused");
    expect(refused.length).toBeGreaterThan(0);
    // the loop spent: only an agent answering "bad" three times gets a child there
    expect(refused[0].route).toContain("CheckAll:refused");
    expect(
      refused.some((p) => p.route.some((x: string) => /^root\.\d+\/Look:thrown$/.test(x))),
    ).toBe(true);
  });

  it("go round a loop twice and still join, the item's own rows for it alone", async () => {
    const out = await compiled(orders());
    const twice = Object.entries(out.paths).find(([n]) => n === "order-look-bad-twice");
    expect(twice?.[1].expect).toBe("done");
    expect(twice?.[1].visits["root.1/Look"]).toBe(3);
    // the other child's rounds are told as well: a path where it went round instead is another one
    expect(twice?.[1].visits["root.2/Look"]).toBe(1);
    const rows = JSON.parse(out.files["processes/Order/scripted/standins.json"]).Fix;
    const own = rows.filter(
      (r: { when?: { path?: string } }) => r.when?.path === "order-look-bad-twice",
    );
    expect(own.map((r: { when: object }) => r.when)).toContainEqual({
      path: "order-look-bad-twice",
      instance: "root.1",
    });
  });

  it("hand on what the parent's file must hold", async () => {
    const out = await compiled(orders());
    const done = Object.values(out.paths).find((p) => p.expect === "done");
    expect(done?.children).toEqual({ Order: 2 });
    expect(done?.files["shared/orders/plums.md"][0]).toMatch(/^Order plums: /);
    expect(done?.files["summary.md"].join("\n")).toMatch(/Order pears: /);
  });

  it("take a branch only another answer to the parent's form leads to", async () => {
    // each order is rushed or not, as the clerk said before the orders were spawned
    const m = orders();
    const [all, order] = m.processes;
    const rush = { type: "string", enum: ["rushed", "calm"] };
    all.cells!.push({ name: "pace", kind: "var", schema: rush, description: "The pace." });
    all.steps.unshift({
      id: "Ask",
      kind: "form",
      role: "clerk",
      description: "Name the pace.",
      outcome: "pace holds it.",
      src: SRC,
      writes: ["pace"],
      form: {
        kind: "questions",
        message: "Which pace?",
        fields: [{ name: "pace", ...rush, description: "The pace.", example: "calm" }],
      },
      answers: [
        { event: "paced", description: "The clerk named it.", set: { pace: "answer.pace" } },
        { event: "refused", declined: true, description: "The clerk refused." },
      ],
      next: { paced: "CheckAll", refused: "refused" },
    } as never);
    all.steps[1].reads = ["pace"];
    all.steps[1].spawn!.parameters!.pace = "vars.pace";
    order.parameters!.push({
      name: "pace",
      schema: rush,
      example: "calm",
      description: "The pace.",
      src: SRC,
    } as never);
    order.steps.unshift({
      id: "Pace",
      kind: "decision",
      description: "Read the pace.",
      outcome: "The pace is known.",
      src: SRC,
      reads: ["pace"],
      branches: [
        {
          event: "isRushed",
          description: "The order is rushed.",
          when: 'params.pace == "rushed"',
          example: { pace: "rushed" },
        },
        { event: "isCalm", description: "It is calm.", when: "true", example: { pace: "calm" } },
      ],
      next: { isRushed: "thrown", isCalm: "Fix" },
    } as never);
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const sent = Object.values(out.paths).flatMap((p) => p.route);
    expect(sent.some((x: string) => /^root\.\d+\/Pace:(isRushed|thrown)$/.test(x))).toBe(true);
  });

  it("open a decision no answer of the parent leads to, and every answer after it has its path", async () => {
    const m = talkModel();
    const p = m.processes[0];
    const bios = p.steps.find((s) => s.id === "Bios")!;
    bios.spawn!.join.ends = ["given", "refused"];
    delete bios.spawn!.missing;
    bios.next = { collected: "Lacking" };
    // a co-speaker who lets the time pass gives none
    const ask = m.processes[1].steps[0];
    ask.answers![1].event = "putOff";
    ask.deadline = { after: "2d", event: "timeUp", description: "Two days passed.", set: {} };
    ask.next = { answered: "Publish", putOff: "Ask", timeUp: "refused" };
    p.steps.push(
      {
        id: "Lacking",
        kind: "decision",
        src: SRC,
        description: "See whether every co-speaker gave a bio.",
        outcome: "Whether a bio is lacking is known.",
        reads: ["coSpeakers"],
        branches: [
          {
            event: "lacking",
            description: "The decision found a co-speaker without a bio.",
            when: 'vars.coSpeakers.exists(s, !(("bios/" + slug(s) + ".md") in shared))',
          },
          { event: "allThere", description: "The decision found every bio.", when: "true" },
        ],
        next: { lacking: "AskAgain", allThere: "Assemble" },
      },
      {
        id: "AskAgain",
        kind: "form",
        role: "chair",
        src: SRC,
        description: "Say whether to ask the co-speakers again.",
        outcome: "The chair said whether to ask again.",
        form: {
          kind: "choice",
          message: "Ask again?",
          options: [
            { value: "again", label: "Again" },
            { value: "without", label: "Without" },
          ],
        },
        answers: [
          {
            event: "without",
            description: "The chair goes on without.",
            when: { choice: "without" },
          },
          { event: "again", description: "The chair asks again.", when: { choice: "again" } },
          { event: "putOff", declined: true, description: "The chair did not answer." },
        ],
        next: { without: "Assemble", again: "Bios", putOff: "AskAgain" },
      },
    );
    const { paths } = await compiled(m);
    const after = Object.values(paths).filter((x) => x.route?.includes("Lacking:lacking"));
    const sent = new Set(after.flatMap((x) => x.route.filter((h: string) => /^AskAgain:/.test(h))));
    expect(sent).toEqual(new Set(["AskAgain:without", "AskAgain:again", "AskAgain:putOff"]));
    // asked again, the co-speakers answer
    const again = after.find((x) => x.route.includes("AskAgain:again"));
    expect(again?.route).toContain("Lacking:allThere");
  });

  it("all end short of the join where the parent counts what came back", async () => {
    const m = orders();
    const [all] = m.processes;
    all.steps[0].next = { allAccepted: "Summarise", someRefused: "Any" };
    all.steps.push({
      id: "Any",
      kind: "decision",
      description: "See whether any order is there.",
      outcome: "It is known whether one is.",
      src: SRC,
      reads: [],
      branches: [
        {
          event: "someThere",
          description: "One is there.",
          when: '"orders/pears.md" in shared || "orders/plums.md" in shared',
        },
        { event: "noneThere", description: "None is there.", when: "true" },
      ],
      next: { someThere: "refused", noneThere: "empty" },
    } as never);
    all.ends.push({ event: "empty", description: "No order.", success: false, src: SRC });
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const ends = Object.values(out.paths).map((p) => p.expect);
    expect([...new Set(ends)].sort()).toContain("empty");
    expect(ends).toContain("refused");
  });

  it("have their form's deadline passed in the test copy that shortens deadlines", async () => {
    const m = orders();
    const order = m.processes[1];
    order.steps[1].next = { good: "Confirm", bad: "Fix", tooBad: "thrown" };
    order.steps.push({
      id: "Confirm",
      kind: "form",
      role: "clerk",
      description: "Confirm the order.",
      outcome: "The clerk confirmed it.",
      src: SRC,
      form: {
        kind: "choice",
        message: "Send it?",
        options: [{ value: "send", label: "Send it" }],
      },
      answers: [
        { event: "confirmed", description: "The clerk confirmed.", when: { choice: "send" } },
        { event: "turnedDown", declined: true, description: "The clerk did not." },
      ],
      deadline: { after: "2d", event: "late", description: "Two days passed." },
      next: { confirmed: "Publish", turnedDown: "thrown", late: "overdue" },
    } as never);
    order.ends.push({ event: "overdue", description: "Too late.", success: false, src: SRC });
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const { short } = out.read("logs/compile.json");
    const late = Object.entries(out.paths)
      .filter(([, p]) => p.route?.some((x: string) => /^root\.\d+\/Confirm:overdue$/.test(x)))
      .map(([n]) => n);
    expect(late.length).toBeGreaterThan(0);
    expect(short.expiry).toEqual(late);
  });

  it("succeed on a second try, after the first came short", async () => {
    const m = orders();
    const [all] = m.processes;
    all.steps[0].next.someRefused = "Again";
    all.steps.push({
      id: "Again",
      kind: "form",
      role: "clerk",
      description: "Have the orders checked once more, or stop.",
      outcome: "The clerk said whether to go on.",
      src: SRC,
      form: { kind: "approval", message: "Check them again?" },
      answers: [
        { event: "again", description: "The clerk said yes.", when: { decision: "approve" } },
        { event: "stopped", description: "The clerk said no.", when: { decision: "reject" } },
        { event: "stopped", declined: true, description: "The clerk said no." },
      ],
      next: { again: "CheckAll", stopped: "refused" },
    } as never);
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const route = ["CheckAll:someRefused", "Again:again", "CheckAll:allAccepted"];
    const twice = Object.values(out.paths).find((p) => route.every((x) => p.route.includes(x)));
    expect(twice?.expect).toBe("done");
    expect(twice?.children.Order).toBeGreaterThanOrEqual(4);
  });

  it("go every way of their own children too", async () => {
    // a shop has its orders checked, and the root has two shops
    const m = orders();
    const [all] = m.processes;
    all.name = "Shop";
    all.ends[0].src = SRC;
    m.processes.unshift({
      name: "Town",
      description: "Every shop's orders are checked.",
      outcome: "Every shop's orders are checked.",
      steps: [
        {
          id: "Shops",
          kind: "spawn",
          description: "Have each shop's orders checked.",
          outcome: "Every shop is done.",
          src: SRC,
          spawn: {
            process: "Shop",
            forEach: '["north", "south"]',
            itemKey: "item",
            join: { event: "checked", description: "Every shop is done.", ends: ["done"] },
            missing: { event: "short", description: "A shop's order was refused." },
          },
          next: { checked: "checked", short: "short" },
        },
      ],
      ends: [
        { event: "checked", description: "Checked.", src: SRC },
        { event: "short", description: "Not checked.", success: false, src: SRC },
      ],
    } as never);
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const ways = Object.values(out.paths).flatMap((p) => p.route);
    // one row for each visit of a child's step: the player takes the first, whichever the compiler counted on
    for (const [name, text] of Object.entries(out.files)) {
      if (!name.endsWith("scripted/standins.json")) continue;
      for (const rows of Object.values(JSON.parse(text)) as {
        when?: object;
        attempt?: number;
      }[][]) {
        const keys = rows.filter((r) => r.when).map((r) => JSON.stringify([r.when, r.attempt]));
        expect(new Set(keys).size).toBe(keys.length);
      }
    }
    // the run counts the children's own children with them
    const both = Object.values(out.paths).find((p) => p.expect === "checked");
    expect(both?.children).toEqual({ Shop: 2, Order: 4 });
    // the order's loop spent, two levels down
    expect(ways.some((x: string) => /^root\.\d+\.\d+\/Look:thrown$/.test(x))).toBe(true);
    expect(ways.some((x: string) => /^root\.\d+\/CheckAll:refused$/.test(x))).toBe(true);
  });

  /** The orders come from whoever starts the run, two of them alike. */
  const typed = (): Model => {
    const m = orders();
    const [all, order] = m.processes;
    order.loops![0].src = SRC;
    all.parameters = [
      {
        name: "wanted",
        schema: { type: "array", items: { type: "string" } },
        example: ["Pears!", "pears"],
        description: "The orders, as written.",
        src: SRC,
      },
    ] as never;
    const sp = all.steps[0].spawn!;
    Object.assign(sp, { forEach: "params.wanted", itemKey: "slug(item)" });
    all.steps[1].files![0].content = "# Summary\n\nEvery order is checked.\n";
    order.steps.find((s) => s.id === "Publish")!.files![0].path = "orders/${slug(params.name)}.md";
    return m;
  };
  const alike = (m: Model) => completeness(m).filter((x) => x.rule === "items-alike");

  it("have real agents tried where the children's agents work too", () => {
    const path = (name: string, went: string[], expect = "done") =>
      ({ name, went, plan: [], json: { expect } }) as never;
    const paths = [
      path("not-done", ["Order/Fix:fixed"], "refused"),
      // a child whose agent cannot work may still be joined: that path ends well too
      path("child-agent-fails", ["Orders/CheckAll:allAccepted", "Order/Fix:failed"]),
      path("all-work", ["Orders/CheckAll:allAccepted", "Order/Fix:fixed", "Order/Look:good"]),
    ];
    expect(realPath(orders(), paths)?.name).toBe("all-work");
    expect(realPath(orders(), paths, "child-agent-fails")?.name).toBe("all-work");
    // with no such path, the one the example parameters lead to
    expect(realPath(orders(), paths.slice(0, 2))?.name).toBe("child-agent-fails");
  });

  it("have real agents tried where nobody overrules what was proposed", () => {
    const path = (name: string, went: string[], against?: number) =>
      ({ name, went, plan: [], json: { expect: "done" }, against }) as never;
    const overruled = path("overruled", ["Order/Fix:fixed"], 1);
    expect(realPath(orders(), [overruled, path("agreed", ["Order/Fix:fixed"])])?.name).toBe(
      "agreed",
    );
    // every agent works on it, though one gives a second answer
    const m = orders();
    const fix = m.processes[1].steps.find((s) => s.id === "Fix")!;
    fix.outcomes = [{ event: "asked", description: "It asks." }, ...fix.outcomes!];
    const given = path("as-given", ["Order/Fix:asked", "Order/Fix:fixed"]);
    expect(realPath(m, [overruled, given], "as-given")?.name).toBe("as-given");
  });

  it("that read alike and would write one file are a finding, unless the list refuses them", async () => {
    const m = typed();
    expect(alike(m).map((x) => x.id)).toEqual(["items-alike:Orders/CheckAll.spawn.itemKey"]);
    // the run stops rather than lose a result
    const key = async (x: Model) =>
      JSON.parse((await compiled(x)).files["processes/Orders/process.fsm.json"]).states[0].spawn
        .key;
    expect(await key(m)).not.toContain('"-" + string(index + 1)');
    // a name in another alphabet makes no job key: that item is numbered
    expect(await key(m)).toMatch(
      /\.matches\("\^\[A-Za-z0-9_\.-\]\{1,80\}\$"\) \? .* : string\(index \+ 1\)\)/,
    );
    m.processes[0].steps.unshift({
      id: "Once",
      kind: "decision",
      description: "Each order is there once, or not.",
      outcome: "Known: each is there once.",
      src: SRC,
      reads: ["wanted"],
      branches: [
        {
          event: "once",
          description: "Each once.",
          when: "params.wanted.all(a, params.wanted.filter(b, slug(b) == slug(a)).size() == 1)",
        },
        { event: "twice", description: "One twice.", when: "true" },
      ],
      next: { once: "CheckAll", twice: "refused" },
    } as never);
    expect(alike(m)).toEqual([]);
  });

  it("that read alike each get a key, where each has a file of its own", async () => {
    const m = typed();
    const order = m.processes[1];
    order.parameters!.push({ ...order.parameters![0], name: "place", example: "1" });
    m.processes[0].steps[0].spawn!.parameters!.place = "string(index + 1)";
    order.steps.find((s) => s.id === "Publish")!.files![0].path = "orders/${params.place}.md";
    expect(alike(m)).toEqual([]);
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const joined = Object.values(out.paths).find((p) => p.route.includes("CheckAll:allAccepted"));
    expect(joined?.children.Order).toBe(2);
  });

  it("stop going round a loop with no bound that leads nowhere", async () => {
    // the clerk may ask for the order again for ever, and nobody ever gives the answer the branch waits for
    const m = orders();
    const order = m.processes[1];
    const start = order.start ?? order.steps[0].id;
    order.cells?.push({
      name: "stamp",
      kind: "var",
      description: "The stamp.",
      schema: { type: "string", enum: ["blue", "red"] },
      example: "blue",
    });
    const fact = (description: string) => ({ description, outcome: description, src: SRC });
    order.steps.push(
      {
        id: "Stamp",
        kind: "form",
        role: "clerk",
        ...fact("The clerk stamps the order."),
        form: { kind: "approval", message: "Stamp ${params.name}?" },
        answers: [
          {
            event: "stamped",
            ...{ description: "Stamped." },
            when: { decision: "approve" },
            set: { stamp: '"blue"' },
          },
          { event: "stamped", declined: true, description: "Stamped later." },
        ],
        next: { stamped: "Sort" },
      },
      {
        id: "Sort",
        kind: "decision",
        ...fact("Red stamps go on."),
        reads: ["stamp"],
        branches: [
          {
            event: "red",
            when: 'vars.stamp == "red"',
            description: "Red.",
            example: { stamp: "red" },
          },
          { event: "other", when: "true", description: "Any other." },
        ],
        next: { red: start, other: "Stamp" },
      },
    );
    order.start = "Stamp";
    // the search of each child ends well before its step limit: under the time a test may take
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    expect(Object.keys(out.paths).length).toBe(0);
  });

  it("keep what a refused answer returned, as the engine does", async () => {
    const m = orders();
    const fix = m.processes[1].steps[0];
    fix.reads = ["name", "state?"];
    const first = fix.outcomes?.[0];
    if (!first) throw new Error("no outcome");
    first.check = 'outputs.text != "?"';
    first.message = "Write a text.";
    first.counterExample = { text: "?", state: "bad" };
    const out = await compiled(m);
    expect(out.problems).toEqual([]);
    const { $given } = out.read("processes/Order/scripted/standins.gen.json");
    const back = Object.entries($given as Record<string, Json>).filter(([n]) => /revise/.test(n));
    const second = back.flatMap(([, x]) =>
      Object.entries(x)
        .filter(([k]) => k.endsWith("/Fix#2"))
        .map(([, v]) => (v as Json).state),
    );
    expect(second).toContain("bad");
    // and what was wrong with it
    const why = back.flatMap(([, x]) =>
      Object.entries(x)
        .filter(([k]) => k.endsWith("/Fix#2"))
        .map(([, v]) => (v as Json).reason),
    );
    expect(why).toContain("Write a text.");
  });

  it("and the root's agents fail a path that hands them anything but what was made", async () => {
    const out = await compiled(talkModel());
    // the player as copied to the library, with the rows of the compiled process
    const dir = mkdtempSync(join(tmpdir(), "standins-"));
    for (const f of ["lib/standins.ts", "scripted/standins.json", "scripted/standins.gen.json"]) {
      mkdirSync(join(dir, f, ".."), { recursive: true });
      writeFileSync(join(dir, f), out.files[`processes/Talk/${f}`]);
    }
    const { play } = await import(join(dir, "lib/standins.ts"));
    const { $given } = out.read("processes/Talk/scripted/standins.gen.json");
    const [path, steps] = Object.entries($given as Record<string, Json>).find(([, x]) =>
      Object.keys(x).some((k) => /^root\/Draft#2$/.test(k)),
    ) ?? ["", {}];
    const want = steps["root/Draft#2"];
    expect(want.reason).toBeTruthy();
    const call = (over: Json) => ({
      inputs: { ...want, ...over.inputs },
      previousReason: over.reason ?? want.reason,
      source: { visit: 2, instance: "root" },
      tools: [],
      files: {
        read: async function* (p: string) {
          if (!over.noFiles) yield new TextEncoder().encode(want[`file:${p.slice(1)}`] ?? "");
        },
        write: async () => {},
      },
    });
    const before = process.env.CHECK_PATH;
    process.env.CHECK_PATH = path;
    try {
      await expect(play("Draft")(call({ reason: "LOST" }))).rejects.toThrow(/was not given/);
      await expect(play("Draft")(call({ noFiles: true }))).rejects.toThrow(/file:blurb\.md is ""/);
      const input = Object.keys(want).find((k) => k !== "reason" && !k.startsWith("file:")) ?? "";
      await expect(play("Draft")(call({ inputs: { [input]: "" } }))).rejects.toThrow(input);
    } finally {
      if (before === undefined) delete process.env.CHECK_PATH;
      else process.env.CHECK_PATH = before;
      rmSync(dir, { recursive: true });
    }
  });

  it("are answered by name: two children's forms never take each other's answers", async () => {
    const out = await compiled(talkModel());
    const asked = Object.values(out.paths).flatMap((p) =>
      p.answers.map((a: { request: string }) => a.request).filter((r: string) => r.includes("/")),
    );
    expect(asked.length).toBeGreaterThan(0);
    for (const r of asked) expect(r).toMatch(/^root(\.\d+)+\/\w+\/\w+$/);
  });
});
