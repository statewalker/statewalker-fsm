// The children of a spawn in the generated paths: each child's own ways are found, a child's end decides the
// parent's event, and what the children hand on is checked.
import { afterAll, describe, expect, it } from "vitest";
import type { Model } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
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
    const rows = JSON.parse(out.files["processes/Order/scripted/standins.json"]).Fix;
    const own = rows.filter(
      (r: { when?: { path?: string } }) => r.when?.path === "order-look-bad-twice",
    );
    expect(own.map((r: { when: object }) => r.when)).toContainEqual({
      path: "order-look-bad-twice",
      name: "pears",
    });
  });

  it("hand on what the parent's file must hold", async () => {
    const out = await compiled(orders());
    const done = Object.values(out.paths).find((p) => p.expect === "done");
    expect(done?.children).toEqual({ Order: 2 });
    expect(done?.files["shared/orders/plums.md"][0]).toMatch(/^Order plums: /);
    expect(done?.files["summary.md"].join("\n")).toMatch(/Order pears: /);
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
