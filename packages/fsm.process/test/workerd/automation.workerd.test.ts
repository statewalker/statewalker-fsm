// An automation the Formalizer made (docs/automation/evals/made/refunds) on a Durable Object in workerd: the whole
// server stops in the middle of the payment, after the money went out and before the answer came.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { Miniflare } from "miniflare";
import { afterAll, beforeAll, expect, it } from "vitest";
import { startOf } from "../../docs/automation/engine/host.ts";
import {
  compile,
  loadModel,
} from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import { buildLibrary, type ProcessBundle } from "../../src/index.ts";
import { nodeBundler } from "../../src/node/index.ts";
import { bundleWorker } from "./harness.ts";

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));
const MADE = here("../../docs/automation/evals/made/refunds");
let tmp: string;
let worker: string;
let bundles: ProcessBundle[];
// biome-ignore lint/suspicious/noExplicitAny: generated JSON
let automation: any;
// biome-ignore lint/suspicious/noExplicitAny: a connector list
let operations: any;

beforeAll(async () => {
  tmp = await mkdtemp(join(tmpdir(), "automation-do-"));
  operations = JSON.parse(await readFile(join(MADE, "operations.json"), "utf8"));
  const { model, problems } = loadModel(join(MADE, "model.json"));
  expect(problems).toEqual([]);
  // biome-ignore lint/style/noNonNullAssertion: no problems, so a model
  const { files } = await compile(model!, tmp, "source.md");
  automation = JSON.parse(files["automation.json"]);
  const library = Object.fromEntries(
    Object.entries(files)
      .filter(([p]) => p.startsWith("processes/"))
      // the wait before a call is tried again, short enough for a test
      .map(([p, t]) => [
        p.slice("processes/".length),
        t.replace(/"\d+m": "(\w+Again)"/g, '"200ms": "$1"'),
      ]),
  );
  const built = await buildLibrary(library, { bundler: nodeBundler() });
  expect(built.issues.filter((i) => (i as { level?: string }).level === "error")).toEqual([]);
  bundles = built.bundles;
  worker = await bundleWorker(here("./automation-worker.ts"));
});
afterAll(() => rm(tmp, { recursive: true, force: true }));

it("pays once, though the server stopped while the payment was made", async () => {
  const paid: number[] = [];
  const mails: { to: string; text: string }[] = [];
  const order = { id: "O-1", customerEmail: "ana@mailbox.example", paid: 80, deliveredOn: "" };
  // delivered yesterday, whatever day the test runs on
  order.deliveredOn = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  let hang = true;
  let reached = () => {};
  const inPayment = new Promise<void>((done) => {
    reached = done;
  });
  const out = async (request: { json(): Promise<unknown> }) => {
    const { Response } = await import("miniflare");
    // biome-ignore lint/suspicious/noExplicitAny: a call
    const { operation, input } = (await request.json()) as any;
    const ok = (output: unknown) => Response.json({ status: "ok", output });
    if (operation === "shop.order") return ok(order);
    if (operation === "payments.refunds")
      return ok({ refunds: paid.map((amount, i) => ({ id: `rf-${i + 1}`, amount })) });
    if (operation === "payments.refund") {
      paid.push(input.amount);
      reached();
      // the money is out, and no answer ever comes
      if (hang) await new Promise(() => {});
      return ok({ id: `rf-${paid.length}` });
    }
    if (operation === "mail.send") mails.push(input);
    return ok({ id: "x" });
  };
  const start = async () => {
    const mf = new Miniflare({
      name: "automation",
      modules: [{ type: "ESModule", path: "worker.js", contents: worker }],
      compatibilityDate: "2025-09-01",
      durableObjectsPersist: join(tmp, "objects"),
      durableObjects: {
        RUN: { className: "FsmRun", useSQLite: true },
        DIRECTORY: { className: "FsmDirectory", useSQLite: true },
      },
      workerLoaders: { LOADER: {} },
      bindings: { OPERATIONS: operations },
      serviceBindings: { OUT: out },
    });
    await mf.ready;
    const call = async (path: string, body: unknown = {}) => {
      const r = await mf.dispatchFetch(`http://x${path}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      const text = await r.text();
      return { status: r.status, body: /^[[{]/.test(text) ? JSON.parse(text) : text };
    };
    return { mf, call };
  };

  const event = { type: "refund.asked", id: "req-7", order: "O-1", amount: 40, reason: "Broken." };
  const { runId, parameters } = startOf(automation, event);
  const first = await start();
  await first.call("/directory/publish", { bundles });
  const begin = { process: automation.process, parameters };
  expect((await first.call(`/runs/${runId}/start`, begin)).status).toBe(200);
  // the same event again: the object is taken
  expect((await first.call(`/runs/${runId}/start`, begin)).status).toBe(409);
  await inPayment;
  await first.mf.dispose();
  hang = false;

  const second = await start();
  let status = "";
  for (let i = 0; i < 200 && status !== "completed"; i++) {
    await new Promise((r) => setTimeout(r, 25));
    status = (await second.call(`/runs/${runId}/status`)).body.status;
  }
  await second.mf.dispose();
  expect(status).toBe("completed");
  expect(paid).toEqual([40]);
  expect(mails.filter((m) => m.to === order.customerEmail)).toHaveLength(1);
  expect(mails[0].text).toContain("40");
});
