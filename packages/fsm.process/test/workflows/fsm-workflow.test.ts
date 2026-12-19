// An FSM run driven through Cloudflare Workflows' instance API (statewalker/statewalker-root#884):
// `create`, `get`, `status`, `pause`, `resume`, `terminate`, `restart`, `sendEvent`; an input
// request is answered by `sendEvent`, a `step.waitForEvent` takes the others. The errors are the
// texts a caller gets from the binding on CellB (workerd's engine across its RPC).
import { describe, expect, it } from "vitest";
import { fsmWorkflow } from "../../src/core/index.ts";
import { engineFor, library, user } from "../helpers.ts";

const expense = () =>
  library(
    [
      {
        key: "Review",
        events: { approve: "Approved.", reject: "Rejected." },
        asks: { ok: { kind: "approval", message: "Approve the expense?" } },
        outputs: { variables: [{ name: "decision" }] },
      },
      {
        key: "Pay",
        events: { paid: "Paid." },
        outputs: { variables: [{ name: "receipt" }] },
      },
    ],
    [
      ["", "*", "Review"],
      ["Review", "approve", "Pay"],
      ["Review", "reject", ""],
      ["Pay", "paid", ""],
    ],
    {
      "handlers/main/review.ts": `export function Review(ctx: any) {\n  ctx.form("ok");\n}\n`,
      "triggers/review.ts": [
        `export const Review = { watch: ["form:ok"], observe: (d: any) => {`,
        `  const f = d.get("form:ok");`,
        `  if (f?.status !== "answered") return undefined;`,
        `  const decision = f.answer.value.decision;`,
        `  return { event: decision, assign: { decision } };`,
        `} };`,
        ``,
      ].join("\n"),
      "handlers/main/pay.ts": [
        `export async function Pay(ctx: any) {`,
        `  const charged = await ctx.step.do("charge", async () => ({ amount: ctx.variables.amount }));`,
        `  const receipt = await ctx.step.waitForEvent("receipt", { type: "receipt", timeout: "1 day" });`,
        `  ctx.variables.receipt = { ...charged, ...receipt.payload };`,
        `}`,
        ``,
      ].join("\n"),
      "triggers/pay.ts": `export const Pay = { watch: ["var:receipt"], observe: (d: any) => (d.get("var:receipt") ? "paid" : undefined) };\n`,
    },
  );

const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((r) => setTimeout(r, 0));
};

describe("an FSM run through the Workflow instance API", () => {
  it("is driven end to end: an input request answered by sendEvent, then a step's event", async () => {
    const { engine, hash } = await engineFor(expense());
    const workflow = fsmWorkflow(engine, { process: hash, actor: user });
    const instance = await workflow.create({ id: "exp-1", params: { amount: 12 } });
    expect(instance.id).toBe("exp-1");
    await settle();
    // Waiting for a person: the request is open.
    expect(await instance.status()).toEqual({ status: "waiting", output: null, error: undefined });

    await instance.pause();
    expect((await instance.status()).status).toBe("paused");
    await instance.resume();
    expect((await instance.status()).status).toBe("waiting");
    await expect(instance.resume()).rejects.toMatchObject({
      name: "Error",
      message:
        'WorkflowError: (instance.cannot_resume) Cannot resume instance with status "waiting"',
    });

    // The request's id is the event's type; its payload is the answer.
    await instance.sendEvent({ type: "ok", payload: { decision: "approve" } });
    await settle();
    expect(engine.handle("exp-1")?.activePath()).toEqual(["P", "Pay"]);
    expect((await instance.status()).status).toBe("waiting");

    // No request of that id: the event goes to the step API's waits.
    const same = await workflow.get("exp-1");
    await same.sendEvent({ type: "receipt", payload: { no: 7 } });
    await settle();
    expect(await same.status()).toEqual({
      status: "complete",
      output: {
        amount: 12,
        decision: "approve",
        receipt: { amount: 12, no: 7 },
      },
      error: undefined,
    });
    await expect(same.terminate()).rejects.toMatchObject({
      message:
        "WorkflowError: (instance.cannot_terminate) Cannot terminate instance since its on a finite state",
    });
  });

  it("refuses an id taken or invalid, and an instance it does not know", async () => {
    const { engine, hash } = await engineFor(expense());
    const workflow = fsmWorkflow(engine, { process: hash, actor: user });
    await workflow.create({ id: "a" });
    await expect(workflow.create({ id: "a" })).rejects.toMatchObject({
      name: "Error",
      message:
        'WorkflowError: (instance.already_exists) Workflow instance with id "a" already exists',
    });
    await expect(workflow.create({ id: "-bad id" })).rejects.toMatchObject({
      name: "Error",
      message: "WorkflowError: Workflow instance has invalid id",
    });
    await expect(workflow.get("nope")).rejects.toThrow("instance.not_found");
    const generated = await workflow.create();
    expect(generated.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("terminates a live run", async () => {
    const { engine, hash } = await engineFor(expense());
    const instance = await fsmWorkflow(engine, { process: hash, actor: user }).create({
      id: "t1",
    });
    await settle();
    await instance.terminate();
    expect(await instance.status()).toEqual({
      status: "terminated",
      output: null,
      error: undefined,
    });
  });

  it("restarts from the start with its params, or from a named state keeping its data", async () => {
    const { engine, hash } = await engineFor(expense());
    const instance = await fsmWorkflow(engine, { process: hash, actor: user }).create({
      id: "r1",
      params: { amount: 5 },
    });
    await settle();
    await instance.sendEvent({ type: "ok", payload: { decision: "approve" } });
    await settle();
    expect(engine.handle("r1")?.activePath()).toEqual(["P", "Pay"]);

    await instance.restart();
    await settle();
    const root = () => engine.snapshot("r1")?.[0];
    expect(root()?.machine.path).toEqual(["P", "Review"]);
    expect(root()?.variables).toEqual({ amount: 5 });
    expect((await instance.status()).status).toBe("waiting");

    await instance.sendEvent({ type: "ok", payload: { decision: "approve" } });
    await settle();
    await instance.restart({ from: { name: "Pay" } });
    await settle();
    expect(root()?.machine.path).toEqual(["P", "Pay"]);
    expect(root()?.visits.Pay).toBe(3);
    expect(root()?.variables).toEqual({ amount: 5, decision: "approve" });
    await expect(instance.restart({ from: { name: "Nowhere" } })).rejects.toMatchObject({
      message:
        'WorkflowError: (instance.cannot_restart) Step "Nowhere" not found in execution history',
    });
  });
});
