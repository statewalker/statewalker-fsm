#!/usr/bin/env node
// `pnpm example <Name>`: runs one example process of examples/processes from a terminal (see
// examples/README.md). Bundles examples/run.ts as scripts/cli.mjs bundles the CLI, and runs it
// with this package's examples folder.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { bundleCli } from "./cli.mjs";

const entry = fileURLToPath(new URL("../examples/run.ts", import.meta.url));
const library = fileURLToPath(new URL("../examples/processes", import.meta.url));
const outfile = fileURLToPath(new URL("../tmp/example/run.mjs", import.meta.url));
const program = `${outfile.replace(/run\.mjs$/, "main.mjs")}`;

await bundleCli(outfile, entry);
// The bundle exports exampleCommand; a small main runs it on the process's stdio.
const { writeFile } = await import("node:fs/promises");
await writeFile(
  program,
  `import { exampleCommand } from "./run.mjs";
const io = {
  cwd: process.cwd(),
  stdout: (t) => process.stdout.write(t),
  stderr: (t) => process.stderr.write(t),
  stdin: process.stdin,
  stdoutStream: process.stdout,
};
exampleCommand(process.argv.slice(2), io, { library: ${JSON.stringify(library)} }).then((code) =>
  process.exit(code),
);
`,
);
const child = spawn(process.execPath, ["--enable-source-maps", program, ...process.argv.slice(2)], {
  stdio: "inherit",
});
child.on("exit", (code, signal) => process.exit(signal ? 1 : (code ?? 1)));
