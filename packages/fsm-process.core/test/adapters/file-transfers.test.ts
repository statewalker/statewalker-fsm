// Transfer streams: file bytes move over webrun-rpc on the same connection as the A2UI profile,
// never inside A2UI frames. A client uploads for a request's surface and field, answers through
// A2UI with the upload, and opens the committed file by its run URI.

import { describe, expect, it } from "vitest";
import { webrunVcs } from "../../src/adapters/vcs/index.ts";
import { fileTransfersClient, serveFileTransfers } from "../../src/adapters/wire/index.ts";
import { type AccessPolicy, type Actor, FileTransferError } from "../../src/core/index.ts";
import { createHistory, type History } from "../../src/history/index.ts";
import { createStateViews, type StateViews } from "../../src/hitl/index.ts";
import { ClientStub } from "../../src/view-objects/index.ts";
import { requestSurfaces } from "../../src/views/index.ts";
import { engineFor, library, until, user } from "../helpers.ts";

const viewer: Actor = { kind: "person", id: "viewer" };
const policy: AccessPolicy = {
  can: (a, act) => a.id !== "viewer" || act === "run.read",
  hasRole: () => false,
};

function scansLibrary() {
  return library(
    [
      {
        key: "Collect",
        events: { done: "Collected." },
        outputs: { variables: [{ name: "answer" }] },
        asks: { scans: { kind: "files", message: "Upload the scans", maxSize: 4_000_000 } },
      },
    ],
    [
      ["", "*", "Collect"],
      ["Collect", "done", ""],
    ],
    {
      "handlers/main/collect.ts": `export function Collect(ctx: any) {\n  ctx.form("scans");\n}\n`,
      "triggers/collect.ts": [
        `export const Collect = { watch: ["form:scans"], observe: (d: any) => {`,
        `  const f = d.get("form:scans");`,
        `  return f?.status === "answered" ? { event: "done", assign: { answer: f.answer } } : undefined;`,
        `} };`,
        ``,
      ].join("\n"),
    },
  );
}

async function setup() {
  let history: History | undefined;
  let views: StateViews | undefined;
  const env = await engineFor(scansLibrary(), {
    policy,
    extensions: (store) => {
      history = createHistory(store, { vcs: webrunVcs() });
      views = createStateViews({ surfaces: requestSurfaces });
      return [history.extension, views.extension];
    },
  });
  const run = await env.engine.start({ process: env.hash, actor: user, runId: "r1" });
  return { ...env, run, history: history as History, views: views as StateViews };
}

/** One connection: A2UI and transfer streams on the same MessageChannel port. */
async function connect(s: Awaited<ReturnType<typeof setup>>, actor: Actor) {
  const { port1, port2 } = new MessageChannel();
  const stop = await s.views.connect("r1", actor, port1);
  const stopFiles = serveFileTransfers(port1, {
    actor,
    run: "r1",
    files: { openFile: s.history.openFile, uploadFile: s.engine.uploadFile },
    addressOf: (surface) => s.views.addressOf("r1", surface),
  });
  const client = new ClientStub(`${actor.id}-client`);
  const frames: unknown[] = [];
  client.onFrame((_d, f) => frames.push(f));
  client.connect(port2);
  const files = fileTransfersClient(port2);
  return {
    client,
    files,
    frames,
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

async function* bytes(size: number, chunk = 65536) {
  for (let i = 0; i < size; i += chunk) {
    yield new Uint8Array(Math.min(chunk, size - i)).map((_, j) => (i + j) & 0xff);
  }
}

describe("transfer streams on the A2UI connection", () => {
  it("uploads for a surface, answers through A2UI, opens the committed file by range", async () => {
    const s = await setup();
    const c = await connect(s, user);
    try {
      await until(() => c.client.surfaceIds().some((id) => id.endsWith("/scans")));
      const surface = c.client.surfaceIds().find((id) => id.endsWith("/scans")) as string;
      const size = 1_500_000;
      const staged = await c.files.uploadFile(
        {
          surface,
          field: "/draft/files",
          name: "scan.bin",
          type: "application/octet-stream",
          size,
        },
        bytes(size),
      );
      expect(staged).toMatchObject({ name: "scan.bin", size });
      const written = await c.client.write(surface, "/answer", {
        action: "accept",
        value: { files: [{ upload: staged.upload }] },
      });
      expect(written.accepted).toBe(true);
      await s.run.finished;
      const opened = await c.files.openFile("run:root/inputs/scans/scan.bin", {
        range: { start: 70_000, length: 4 },
      });
      expect(opened.reference).toMatchObject({ size, hash: staged.hash });
      const got: number[] = [];
      for await (const b of opened.content) got.push(...b);
      expect(got).toEqual([70_000, 70_001, 70_002, 70_003].map((n) => n & 0xff));
      // No bytes in A2UI: every A2UI frame is a JSON string, and none holds the file.
      const a2ui = c.frames.filter(
        (f) => typeof f === "string" || (f && typeof f === "object" && !("type" in (f as object))),
      );
      expect(JSON.stringify(a2ui).length).toBeLessThan(200_000);
    } finally {
      c.close();
    }
  });

  it("refusals reach the client with their code: over a limit, and not allowed to answer", async () => {
    const s = await setup();
    const c = await connect(s, user);
    const v = await connect(s, viewer);
    try {
      await until(() => c.client.surfaceIds().some((id) => id.endsWith("/scans")));
      const surface = c.client.surfaceIds().find((id) => id.endsWith("/scans")) as string;
      const code = async (p: Promise<unknown>) =>
        p.then(
          () => "accepted",
          (e) => (e instanceof FileTransferError ? e.code : String(e)),
        );
      let pulled = 0;
      async function* liar() {
        for await (const b of bytes(8_000_000)) {
          pulled++;
          yield b;
        }
      }
      const meta = {
        surface,
        field: "/draft/files",
        name: "a.bin",
        type: "application/octet-stream",
      };
      expect(await code(c.files.uploadFile({ ...meta, size: 5_000_000 }, bytes(5_000_000)))).toBe(
        "too-large",
      );
      expect(await code(c.files.uploadFile({ ...meta, size: 100 }, liar()))).toBe("size-mismatch");
      expect(pulled).toBeLessThan(10);
      expect(await code(v.files.uploadFile({ ...meta, size: 3 }, bytes(3)))).toBe("not-writable");
      expect(
        await code(c.files.uploadFile({ ...meta, surface: "root/Nope/1/x", size: 3 }, bytes(3))),
      ).toBe("gone");
      expect(await code(c.files.openFile("run:root/data/../../x"))).toBe("invalid");
    } finally {
      c.close();
      v.close();
    }
  });
});
