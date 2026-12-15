// The DocSite demo's server (`pnpm docsite`, scripts/docsite.mjs): a Node host over a home seeded
// with DocSite's registered run and its scenarios (fsm-process.core's examples/docsite-run.ts),
// serving the debugger built with the example processes. Agent states replay the run's
// recordings; with --live they call Claude Code (`claude` on PATH, logged in), and --source starts
// a fresh real run on a folder.
import { existsSync } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { createAgents, scriptedAdapter, singleUserPolicy } from "@statewalker/fsm-process.core";
import { cliAdapter, createNodeHost, serveEngine } from "@statewalker/fsm-process.core/node";
import { WebSocketServer } from "ws";
import {
  DOCSITE_OWNER,
  seedDocSiteRun,
} from "../../../packages/fsm-process.core/examples/docsite-run.ts";
import { decodeLibrary, LIBRARY_FILE } from "../../fsm-process-explorer/src/library-file.ts";

const { values } = parseArgs({
  options: {
    app: { type: "string" },
    fixture: { type: "string" },
    home: { type: "string", default: ".docsite" },
    port: { type: "string", default: "5180" },
    live: { type: "boolean", default: false },
    reset: { type: "boolean", default: false },
    source: { type: "string" },
    project: { type: "string" },
  },
});
const app = resolve(values.app as string);
const home = resolve(values.home as string);
const live = values.live === true || values.source !== undefined;

if (values.reset) await rm(home, { recursive: true, force: true });
if (!existsSync(join(home, "runs", "real"))) {
  const fixture = await seedDocSiteRun(home, {
    agents: live ? "live" : "recorded",
    dir: resolve(values.fixture as string),
  });
  console.log(
    `seeded ${home}: the run "${fixture.run}" and ${fixture.scenarios.length} scenarios (${
      live ? "live agents" : "replaying the recorded agent calls"
    })`,
  );
}

const host = await createNodeHost({
  home,
  actor: DOCSITE_OWNER,
  policy: singleUserPolicy(DOCSITE_OWNER),
  resumeRuns: true,
  agents: (loader, { recorded }) =>
    createAgents({
      adapters: { scripted: scriptedAdapter({ loader }), recorded, claude: cliAdapter("claude") },
      // A run started from the debugger: Claude Code when live, the stand-ins otherwise.
      default: live ? "claude" : "scripted",
    }),
});
await host.publish(decodeLibrary(await readFile(join(app, LIBRARY_FILE), "utf8")));

if (values.source) {
  const source = resolve(values.source);
  const project = values.project ?? source.split(/[\\/]/).filter(Boolean).pop() ?? "project";
  const runId = `docsite-${Date.now()}`;
  await host.start("DocSite", { runId, parameters: { source, project } });
  console.log(`started the real run ${runId} on ${source}`);
}

const server = await serveEngine({
  host,
  app,
  port: Number(values.port),
  webSockets: new WebSocketServer({ noServer: true }),
  debugger: { maxTracks: 20 },
});
const url = server.url.replace("127.0.0.1", "localhost");
console.log(`\nThe debugger: ${url}`);
for (const run of ["real", "scenario-sections", "scenario-recovery", "scenario-approval"]) {
  console.log(`  ${`${url}#run=${run}`.padEnd(48)} ${run === "real" ? "the registered run" : ""}`);
}
console.log("Ctrl+C stops it; the runs stay in the home.");
const stop = async () => {
  await server.close();
  await host.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
