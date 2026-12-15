import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PassThrough } from "node:stream";
import { pathToFileURL } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  type CompletionItem,
  type CompletionList,
  createConnection,
  type PublishDiagnosticsParams,
  StreamMessageReader,
  StreamMessageWriter,
} from "vscode-languageserver/node";
import { startServer } from "../src/index.ts";
import { nodeHost } from "../src/node/index.ts";
import { EXAMPLES } from "./fixtures.ts";

/** A server and a client talking LSP over a pair of in-memory streams, as over stdio. */
function connect() {
  const up = new PassThrough();
  const down = new PassThrough();
  const server = createConnection(new StreamMessageReader(up), new StreamMessageWriter(down));
  startServer(server, nodeHost());
  server.listen();
  const client = createConnection(new StreamMessageReader(down), new StreamMessageWriter(up));
  const published: PublishDiagnosticsParams[] = [];
  const waiters: Array<() => void> = [];
  client.onNotification("textDocument/publishDiagnostics", (p: PublishDiagnosticsParams) => {
    published.push(p);
    for (const w of waiters.splice(0)) w();
  });
  client.listen();
  /** Resolves once a publication for `uri` satisfies `test`. */
  const diagnosticsFor = (uri: string, test: (p: PublishDiagnosticsParams) => boolean) =>
    new Promise<PublishDiagnosticsParams>((resolve) => {
      const check = () => {
        const hit = [...published].reverse().find((p) => p.uri === uri);
        if (hit && test(hit)) resolve(hit);
        else waiters.push(check);
      };
      check();
    });
  return { client, server, diagnosticsFor };
}

describe("the server", () => {
  let dir: string;
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "fsm-lsp-"));
    await cp(EXAMPLES, dir, { recursive: true });
  });
  afterEach(async () => rm(dir, { recursive: true, force: true }));

  it("publishes validate's issues for an open chart, from its unsaved text, and clears them", async () => {
    const { client, server, diagnosticsFor } = connect();
    const init = await client.sendRequest("initialize", {
      processId: null,
      rootUri: pathToFileURL(dir).href,
      capabilities: {},
    });
    expect(init).toMatchObject({ capabilities: { completionProvider: {} } });
    client.sendNotification("initialized", {});

    const path = join(dir, "Travel", "process.fsm.json");
    const uri = pathToFileURL(path).href;
    const { readFile } = await import("node:fs/promises");
    const text = await readFile(path, "utf8");
    const broken = text.replace('["Choose", "rail", ""]', '["Choose", "bus", ""]');
    client.sendNotification("textDocument/didOpen", {
      textDocument: { uri, languageId: "json", version: 1, text: broken },
    });
    const bad = await diagnosticsFor(uri, (p) => p.diagnostics.some((d) => d.code === "fsm/M2"));
    expect(bad.diagnostics.find((d) => d.code === "fsm/M2")?.message).toContain('"bus"');

    client.sendNotification("textDocument/didChange", {
      textDocument: { uri, version: 2 },
      contentChanges: [{ text }],
    });
    await diagnosticsFor(uri, (p) => !p.diagnostics.some((d) => d.code === "fsm/M2"));

    const items = (await client.sendRequest("textDocument/completion", {
      textDocument: { uri },
      position: { line: 4, character: text.split("\n")[4].indexOf('"rail"') + 2 },
    })) as CompletionItem[] | CompletionList;
    const labels = (Array.isArray(items) ? items : items.items).map((i) => i.label);
    expect(labels).toEqual(expect.arrayContaining(["rail", "air"]));

    client.dispose();
    server.dispose();
  });

  it("reports a file saved on disk, through the library read from disk", async () => {
    const { client, server, diagnosticsFor } = connect();
    await client.sendRequest("initialize", { processId: null, rootUri: null, capabilities: {} });
    client.sendNotification("initialized", {});
    const manifest = join(dir, "Travel", "process.json");
    await writeFile(manifest, "{ not json");
    const chart = pathToFileURL(join(dir, "Travel", "process.fsm.json")).href;
    const { readFile } = await import("node:fs/promises");
    client.sendNotification("textDocument/didOpen", {
      textDocument: {
        uri: chart,
        languageId: "json",
        version: 1,
        text: await readFile(join(dir, "Travel", "process.fsm.json"), "utf8"),
      },
    });
    const got = await diagnosticsFor(pathToFileURL(manifest).href, (p) =>
      p.diagnostics.some((d) => d.code === "F1"),
    );
    expect(got.diagnostics[0].message).toContain("does not parse");
    client.dispose();
    server.dispose();
  });
});
