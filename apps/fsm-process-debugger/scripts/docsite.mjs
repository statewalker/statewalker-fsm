#!/usr/bin/env node
// `pnpm docsite [options]`: the DocSite demo (statewalker/statewalker-fsm#356) on this computer.
// Builds the debugger with fsm-process.core's example processes into .docsite-app/, bundles
// scripts/docsite-server.ts (the engine read from its sources, as `pnpm cli` does) and runs it:
//
//   --home <dir>       the host's home (default .docsite): seeded once with the registered run
//   --port <n>         the debugger's port (default 5180)
//   --live             scenarios and new runs call Claude Code (`claude`, logged in) for real
//   --source <dir>     also starts a fresh real run on that folder (implies --live)
//   --project <name>   the project's name in that run (default: the folder's name)
//   --reset            removes the home first
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { bundleCli } from "../../../packages/fsm-process.core/scripts/cli.mjs";
import { build } from "../build.mjs";

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const app = here("../.docsite-app");
console.log("building the debugger with the example processes…");
await build({
  outdir: app,
  library: here("../../../packages/fsm-process.core/examples/processes"),
});
const server = await bundleCli(here("../.build/docsite-server.mjs"), here("./docsite-server.ts"));
const child = spawn(
  process.execPath,
  [
    "--enable-source-maps",
    server,
    "--app",
    app,
    "--fixture",
    here("../../../packages/fsm-process.core/examples/processes/DocSite/examples/run"),
    ...process.argv.slice(2),
  ],
  { stdio: "inherit" },
);
child.on("exit", (code) => process.exit(code ?? 0));
