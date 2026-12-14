// The runtimes an app's end-to-end tests run its engine on (statewalker/statewalker-root#768),
// one suite per runtime over the same built app:
//
//   browser   the page's own Worker (OPFS, Web Locks): a static server, nothing else
//   node      a Node host (`createNodeHost`) behind the Node engine server (`serveEngine`), which
//             serves the app, the engine file and the engine's WebSocket; a fresh home per test
//
// `FSM_RUNTIMES` (comma-separated) picks some; all by default. The debugger's tests use this too.

import { mkdtemp, readFile, rm } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { singleUserPolicy } from "@statewalker/fsm-process.core";
import { createNodeHost, serveEngine } from "@statewalker/fsm-process.core/node";
import { WebSocketServer } from "ws";
// @ts-expect-error: a plain ES module without declarations
import { serve } from "../build.mjs";
import { decodeLibrary, LIBRARY_FILE } from "../src/library-file.ts";

export type RuntimeName = "browser" | "node";

const ALL: RuntimeName[] = ["browser", "node"];

/** The runtimes to test: `FSM_RUNTIMES`, or all. */
export const RUNTIMES: RuntimeName[] = process.env.FSM_RUNTIMES
  ? (process.env.FSM_RUNTIMES.split(",").map((s) => s.trim()) as RuntimeName[]).filter((r) =>
      ALL.includes(r),
    )
  : ALL;

/** An engine on a runtime, serving the built app at `url`. */
export type Runtime = {
  readonly name: RuntimeName;
  readonly url: string;
  /** Stops the engine and starts it again on the same state, at the same address. */
  restart(): Promise<void>;
  close(): Promise<void>;
};

/** The one person of a local engine, as the apps' Workers have it. */
const me = { kind: "person" as const, id: "me" };

/** The browser runtime: one static server for every test (each test has its own browser context). */
async function browserRuntime(app: string): Promise<Runtime> {
  const { server, url } = (await serve(app)) as { server: Server; url: string };
  return {
    name: "browser",
    url,
    async restart() {},
    async close() {
      server.close();
    },
  };
}

/** The Node runtime: a host in its own home, the library of the app's build published. */
async function nodeRuntime(app: string): Promise<Runtime> {
  const home = await mkdtemp(join(tmpdir(), "fsm-app-node-"));
  const bundles = decodeLibrary(await readFile(join(app, LIBRARY_FILE), "utf8"));
  let stop: (() => Promise<void>) | undefined;
  let port = 0;
  let url = "";
  const start = async (resumeRuns: boolean) => {
    const started = await createNodeHost({
      home,
      actor: me,
      policy: singleUserPolicy(me),
      resumeRuns,
    });
    await started.publish(bundles);
    const webSockets = new WebSocketServer({ noServer: true });
    const server = await serveEngine({
      host: started,
      app,
      port,
      webSockets,
      debugger: { maxTracks: 20 },
    });
    url = server.url.replace("127.0.0.1", "localhost");
    port = Number(new URL(server.url).port);
    stop = async () => {
      for (const client of webSockets.clients) client.terminate();
      await server.close();
      await started.close();
    };
  };
  await start(false);
  return {
    name: "node",
    get url() {
      return url;
    },
    async restart() {
      await stop?.();
      await start(true);
    },
    async close() {
      await stop?.();
      await rm(home, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

/** Starts `name`'s engine over the built app in `app`. */
export function startRuntime(name: RuntimeName, app: string): Promise<Runtime> {
  return name === "node" ? nodeRuntime(app) : browserRuntime(app);
}
