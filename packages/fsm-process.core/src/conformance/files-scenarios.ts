// Files scenarios: uploads for a files request (accepted, refused by a limit and by the upload
// check, expired), and reads of run files (ranged, at a stamp), through the engine API.
import { ClientStub } from "@statewalker/shared-views";
import { fileTransfersClient, serveFileTransfers } from "../adapters/wire/index.ts";
import { type AccessPolicy, FileTransferError, type UploadCheck } from "../core/index.ts";
import type { StateViews } from "../hitl/index.ts";
import { type Setup, setup, user } from "./engine-scenarios.ts";
import type { Scenario, ScenarioHost } from "./index.ts";
import { check, json } from "./util.ts";

const everyone: AccessPolicy = { can: () => true, hasRole: () => false };
const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

/** Claim: Draft writes the claim twice, Collect asks for receipts (files), then it ends. */
export function claimLibrary(limits: Record<string, unknown> = {}): Record<string, string> {
  return {
    "Claim/process.json": file({ name: "Claim", version: 1, description: "A claim." }),
    "Claim/process.fsm.json": file({
      key: "Claim",
      description: "Draft a claim, then collect its receipts.",
      outcome: "Collected.",
      transitions: [
        ["", "*", "Draft"],
        ["Draft", "drafted", "Collect"],
        ["Collect", "collected", ""],
        ["Collect", "declined", ""],
      ],
      states: [
        {
          key: "Draft",
          description: "Draft the claim.",
          outcome: "Drafted.",
          outputs: { files: [{ path: "claim.md", description: "The claim." }] },
          events: { drafted: "Drafted." },
        },
        {
          key: "Collect",
          description: "Collect the receipts.",
          outcome: "Collected.",
          events: { collected: "Collected.", declined: "No receipts." },
          outputs: { variables: [{ name: "receipts", description: "The receipts uploaded." }] },
          asks: { receipts: { kind: "files", message: "Upload the receipts", ...limits } },
        },
      ],
    }),
    "Claim/handlers/main/claim.ts": [
      `export async function Draft(ctx: any) {`,
      `  await ctx.files.write("claim.md", "draft 1");`,
      `  await ctx.files.write("claim.md", "draft 2");`,
      `}`,
      `export async function Collect(ctx: any) {`,
      `  await ctx.ask("receipts").catch(() => {});`,
      `}`,
      ``,
    ].join("\n"),
    "Claim/triggers/claim.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Draft = observe({ watch: ["file:/claim.md"] }, (d) =>`,
      `  d.get("file:/claim.md") === "draft 2" ? "drafted" : undefined,`,
      `);`,
      `export const Collect = observe({ watch: ["form:receipts"] }, (d) => {`,
      `  const r: any = d.get("form:receipts");`,
      `  if (r?.status === "answered")`,
      `    return { event: "collected", assign: { receipts: r.answer.value.files } };`,
      `  if (r?.status === "declined") return { event: "declined", assign: { receipts: [] } };`,
      `  return undefined;`,
      `});`,
      ``,
    ].join("\n"),
  };
}

const address = { instance: "root", state: "Collect", key: "receipts" };

async function* chunks(...parts: string[]) {
  for (const p of parts) yield encoder.encode(p);
}

async function text(content: AsyncIterable<Uint8Array>) {
  let out = "";
  for await (const b of content) out += decoder.decode(b, { stream: true });
  return out + decoder.decode();
}

async function started(host: ScenarioHost, options: Parameters<typeof setup>[2] = {}, limits = {}) {
  const s = await setup(host, claimLibrary(limits), { policy: everyone, ...options });
  const run = await s.engine.start({
    process: s.hashes.get("Claim") as string,
    actor: user,
    runId: "r1",
  });
  const data = s.engine.data("r1");
  check(data, "the run is live");
  for (let i = 0; i < 400 && !data.list().length; i++) await new Promise((r) => setTimeout(r, 0));
  check(data.list().length === 1, "the receipts are asked");
  await committed(s);
  return { s, run, data };
}

/** Waits until the run's last commit covers its history (asking makes a commit). */
async function committed(s: Setup) {
  const last = async () => {
    let stamp = "";
    for await (const e of s.history.entries("r1", "root")) stamp = e.stamp;
    return stamp;
  };
  for (let i = 0; i < 400; i++) {
    const [entry] = await s.history.runs();
    if (entry && entry.stamp === (await last())) return;
    await new Promise((r) => setTimeout(r, 0));
  }
  check(false, "the run is committed");
}

const upload = (s: Setup, name: string, parts: string[], size?: number) =>
  s.engine.uploadFile(
    {
      run: "r1",
      address,
      field: "files",
      name,
      type: "text/plain",
      size: size ?? parts.join("").length,
    },
    chunks(...parts),
    user,
  );

async function refusal(p: Promise<unknown>): Promise<string | undefined> {
  try {
    await p;
    return undefined;
  } catch (e) {
    if (e instanceof FileTransferError) return e.code;
    throw e;
  }
}

async function exists(s: Setup, path: string) {
  return s.runStore.files.exists(path);
}

export const filesScenarios: Scenario[] = [
  {
    name: "files: an upload is staged, committed with the answer under inputs/, and read back",
    async run(host) {
      const { s, run, data } = await started(host);
      const staged = await upload(s, "taxi.txt", ["12.50 ", "EUR"]);
      check(staged.size === 9, `the upload is sized: ${json(staged)}`);
      check(!(await exists(s, "/runs/r1/instances/root/inputs")), "staged outside the run");
      const outcome = await data.answer(
        address,
        { action: "accept", value: { files: [staged] } },
        user,
      );
      check(outcome.accepted, `the answer is accepted: ${json(outcome)}`);
      const end = await run.finished;
      check(end.status === "completed", `the run completes: ${json(end)}`);
      const opened = await s.history.openFile("r1", "run:root/inputs/receipts/taxi.txt", {
        actor: user,
      });
      check(opened.reference.hash === staged.hash, `the hash is kept: ${json(opened.reference)}`);
      check((await text(opened.content)) === "12.50 EUR", "the content is committed");
      const answers = [];
      for await (const e of s.history.entries("r1", "root"))
        if (e.type === "answer") answers.push(e);
      const recorded = answers[0]?.type === "answer" ? answers[0].answer : undefined;
      check(
        recorded?.action === "accept" && json(recorded.value.files) === json([opened.reference]),
        `the answer records the file reference, not the upload: ${json(recorded)}`,
      );
    },
  },
  {
    name: "files: an upload over the request's limit is cut off and refused",
    async run(host) {
      const { s } = await started(host, {}, { maxSize: 4 });
      const atStart = await refusal(upload(s, "big.txt", ["12345"]));
      check(atStart === "too-large", `refused at the start: ${atStart}`);
      const cutOff = await refusal(upload(s, "liar.txt", ["1234", "5678"], 4));
      check(cutOff === "size-mismatch", `cut off past its declared size: ${cutOff}`);
      check(!(await exists(s, "/uploads/r1")), "nothing is staged");
    },
  },
  {
    name: "files: the upload check refuses an upload before it is staged",
    async run(host) {
      const uploadCheck: UploadCheck = {
        async check(_upload, content) {
          return (await text(content)).includes("virus")
            ? { ok: false, reason: "infected" }
            : { ok: true };
        },
      };
      const { s } = await started(host, { uploadCheck });
      const code = await refusal(upload(s, "bad.txt", ["a virus"]));
      check(code === "refused", `refused by the check: ${code}`);
      check(!(await exists(s, "/uploads/r1")), "nothing is staged");
    },
  },
  {
    name: "files: unused uploads expire after 24 h and an answer can no longer name them",
    async run(host) {
      const { s, data } = await started(host);
      const staged = await upload(s, "old.txt", ["x"]);
      s.clock.advance(24 * 3600_000 + 1);
      await s.engine.expireUploads();
      check(!(await exists(s, "/uploads/r1")), "the upload is gone");
      const outcome = await data.answer(
        address,
        { action: "accept", value: { files: [staged] } },
        user,
      );
      check(!outcome.accepted && outcome.refusal === "invalid", `refused: ${json(outcome)}`);
    },
  },
  {
    name: "files: a ranged download, and a read ?at= a history entry",
    async run(host) {
      const { s, data, run } = await started(host);
      const staged = await upload(s, "digits.txt", ["0123456789"]);
      await data.answer(address, { action: "accept", value: { files: [staged] } }, user);
      await run.finished;
      const ranged = await s.history.openFile("r1", "run:root/inputs/receipts/digits.txt", {
        actor: user,
        range: { start: 2, length: 3 },
      });
      check((await text(ranged.content)) === "234", "the range is read");
      check(ranged.reference.size === 10, "the reference gives the whole size");
      const writes = [];
      for await (const e of s.history.entries("r1", "root")) if (e.type === "write") writes.push(e);
      const first = await s.history.openFile("r1", `run:root/data/claim.md?at=${writes[0].stamp}`, {
        actor: user,
      });
      check((await text(first.content)) === "draft 1", "?at= reads the file as it was then");
      const latest = await s.history.openFile("r1", "run:root/data/claim.md", { actor: user });
      check((await text(latest.content)) === "draft 2", "without ?at=, the latest commit");
    },
  },
];

/** A client on one connection: the A2UI profile and the transfer streams on the same port. */
async function connectBoth(host: ScenarioHost, s: Setup, actor = user) {
  const { port1, port2 } = new MessageChannel();
  const views = s.views as StateViews;
  const stop = await views.connect("r1", actor, port1);
  const stopFiles = serveFileTransfers(port1, {
    actor,
    run: "r1",
    files: { openFile: s.history.openFile, uploadFile: s.engine.uploadFile },
    addressOf: (surface) => views.addressOf("r1", surface),
  });
  const problems: string[] = [];
  const client = new ClientStub(`${actor.id}-client`);
  client.onFrame((direction, frame) => {
    // Transfer streams share the port: only the A2UI frames (JSON strings) are checked.
    if (
      typeof frame !== "string" &&
      (typeof frame !== "object" || frame === null || "type" in frame)
    )
      return;
    const problem = host.checkFrame?.(direction, frame);
    if (problem) problems.push(problem);
  });
  client.connect(port2);
  const files = fileTransfersClient(port2);
  return {
    client,
    files,
    problems,
    close() {
      files.close();
      stopFiles();
      stop();
      client.close();
      port1.close();
      port2.close();
    },
  };
}

filesScenarios.push({
  name: "files: over the A2UI connection, a client uploads for a surface, answers and opens the file",
  async run(host) {
    const { s, run } = await started(host, { views: true });
    const c = await connectBoth(host, s);
    try {
      let surface: string | undefined;
      for (let i = 0; i < 400 && !surface; i++) {
        // Shown once its components and data model arrived (in a browser each frame is a task).
        surface = c.client
          .surfaceIds()
          .find(
            (id) =>
              id.endsWith("/receipts") &&
              c.client.version(id) !== undefined &&
              !!c.client.surface(id)?.components.length,
          );
        if (!surface) await new Promise((r) => setTimeout(r, 0));
      }
      check(surface, "the client shows the request");
      const components = c.client.surface(surface)?.components ?? [];
      const button = components.find(
        (x) =>
          (x.action as { functionCall?: { call?: string } } | undefined)?.functionCall?.call ===
          "uploadFile",
      );
      check(button, `the surface offers uploadFile: ${json(components)}`);
      const field = (button.action as { functionCall: { args: { field: string } } }).functionCall
        .args.field;
      const staged = await c.files.uploadFile(
        { surface, field, name: "bus.txt", type: "text/plain", size: 4 },
        chunks("2.40"),
      );
      const written = await c.client.write(surface, "/answer", {
        action: "accept",
        value: { files: [{ upload: staged.upload }] },
      });
      check(written.accepted, `the answer is accepted: ${json(written)}`);
      await run.finished;
      const opened = await c.files.openFile("run:root/inputs/receipts/bus.txt");
      check((await text(opened.content)) === "2.40", "the file is read over its transfer stream");
      check(!c.problems.length, `frames: ${c.problems.join("\n")}`);
    } finally {
      c.close();
    }
  },
});
