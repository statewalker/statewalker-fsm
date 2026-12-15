// An engine with history, state views, transfer streams, its library and the explorer, all in
// process; the explorer and each run's views reached over MessageChannels, as a page reaches a
// Worker.
import {
  type Actor,
  buildLibrary,
  createEngine,
  createEngineApi,
  createExplorer,
  createHistory,
  createStateViews,
  filesProcessLibrary,
  filesRunStore,
  fileTransfersClient,
  requestSurfaces,
  serveFileTransfers,
  singleUserPolicy,
  systemClock,
  webrunVcs,
} from "@statewalker/fsm-process.core";
import { nodeBundler } from "@statewalker/fsm-process.core/node";
import { ClientStub } from "@statewalker/fsm-process.core/views";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { type ExplorerHost, transferFiles } from "../src/index.ts";

export const me: Actor = { kind: "person", id: "me" };

const file = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`;

/** `Greeting`: parameters of every kind, an approval, then a files request; it shows a file. */
export function library(): Record<string, string> {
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
        ["Approve", "approve", "Collect"],
        ["Approve", "reject", ""],
        ["Approve", "declined", ""],
        ["Collect", "collected", "Show"],
        ["Show", "seen", ""],
      ],
      states: [
        {
          key: "Approve",
          description: "Approve the greeting.",
          outcome: "Decided.",
          outputs: { variables: [{ name: "decision", required: false }] },
          events: { approve: "Approved.", reject: "Rejected.", declined: "Turned down." },
          asks: { ok: { kind: "approval", message: "Greet them?" } },
        },
        {
          key: "Collect",
          description: "Collect a card.",
          outcome: "A card is attached.",
          outputs: { variables: [{ name: "card", required: false }] },
          events: { collected: "Attached." },
          asks: {
            card: { kind: "files", message: "Attach a card", maxFiles: 1, accept: [".txt"] },
          },
        },
        {
          key: "Show",
          description: "Show the greeting.",
          outcome: "Seen.",
          outputs: { files: [{ path: "greeting.md", description: "The greeting." }] },
          events: { seen: "Seen." },
        },
      ],
    }),
    // The handlers open the asks and the action; the triggers observe their answers.
    "Greeting/handlers/main/greeting.ts": [
      `export function Approve(ctx: any) {`,
      `  ctx.form("ok");`,
      `}`,
      `export function Collect(ctx: any) {`,
      `  ctx.form("card");`,
      `}`,
      `export async function Show(ctx: any) {`,
      `  await ctx.files.write("greeting.md", "# Hello\\n");`,
      `  ctx.show("greeting", { kind: "file", path: "greeting.md", label: "Greeting" });`,
      `  ctx.action("seen", { label: "Seen" });`,
      `}`,
      ``,
    ].join("\n"),
    "Greeting/triggers/greeting.ts": [
      `import { observe } from "@statewalker/fsm-process.core/triggers";`,
      `export const Approve = observe({ watch: ["form:ok"] }, (d) => {`,
      `  const form: any = d.get("form:ok");`,
      `  if (form?.status === "declined") return "declined";`,
      `  if (form?.status !== "answered") return undefined;`,
      `  const decision = form.answer.value.decision;`,
      `  return { event: decision, assign: { decision } };`,
      `});`,
      `export const Collect = observe({ watch: ["form:card"] }, (d) => {`,
      `  const form: any = d.get("form:card");`,
      `  if (form?.status === "declined") return "collected";`,
      `  if (form?.status !== "answered") return undefined;`,
      `  return { event: "collected", assign: { card: form.answer.value } };`,
      `});`,
      `export const Show = observe({ watch: ["form:actions"] }, (d) =>`,
      `  (d.get("form:actions") as any)?.actions?.seen?.run ? "seen" : undefined,`,
      `);`,
      ``,
    ].join("\n"),
  };
}

/** The engine, the explorer and a host, in process; `picked` is what the file picker returns. */
export async function setup(picked: File[] = [], options: { runsPage?: number } = {}) {
  const built = await buildLibrary(library(), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(JSON.stringify(built.issues));
  const runStore = filesRunStore(new MemFilesApi());
  const processes = filesProcessLibrary(runStore.files);
  const history = createHistory(runStore, { vcs: webrunVcs() });
  const views = createStateViews({ surfaces: requestSurfaces });
  const engine = createEngine({
    runStore,
    clock: systemClock(),
    loader: processes.loader,
    policy: singleUserPolicy(me),
    extensions: [history.extension, views.extension],
  });
  const api = createEngineApi({ engine, history, library: processes });
  await api.publish(me, built.bundles);
  const explorer = createExplorer({ api, engine, ...options });

  const { port1, port2 } = new MessageChannel();
  const stop = explorer.connect(me, port1);
  const client = new ClientStub("page");
  client.connect(port2);

  const closers: Array<() => void> = [];
  const host: ExplorerHost = {
    connectRun(run) {
      const channel = new MessageChannel();
      // The views listen first: a port started earlier would drop the client's hello.
      const stopViews = views.connect(run, me, channel.port1);
      const stopFiles = stopViews.then(() =>
        serveFileTransfers(channel.port1, {
          files: {
            openFile: history.openFile,
            openArchive: history.openArchive,
            uploadFile: engine.uploadFile,
          },
          actor: me,
          run,
          addressOf: (surface) => views.addressOf(run, surface),
        }),
      );
      const transfers = transferFiles(channel.port2);
      const close = () => {
        void stopViews.then((s) => s());
        void stopFiles.then((s) => s());
        transfers.close();
        channel.port1.close();
        channel.port2.close();
      };
      closers.push(close);
      const files = { ...transfers.files, pickFiles: async () => picked };
      return { port: channel.port2, files, close };
    },
    async openArchive(run, uri, format) {
      const channel = new MessageChannel();
      const stopFiles = serveFileTransfers(channel.port1, {
        files: {
          openFile: history.openFile,
          openArchive: history.openArchive,
          uploadFile: engine.uploadFile,
        },
        actor: me,
        run,
      });
      const client = fileTransfersClient(channel.port2);
      closers.push(() => {
        stopFiles();
        client.close();
        channel.port1.close();
        channel.port2.close();
      });
      const { archive, content } = await client.openArchive(uri, { format });
      return { name: archive.name, type: archive.type, content };
    },
  };
  return {
    api,
    engine,
    client,
    host,
    async close() {
      stop();
      client.close();
      for (const c of closers) c();
      await explorer.close();
      port1.close();
      port2.close();
    },
  };
}
