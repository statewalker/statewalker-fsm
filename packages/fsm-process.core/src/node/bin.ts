#!/usr/bin/env node
// The `fsm-process` executable: the CLI on the process's arguments and stdio.
import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type CliIo, runCli } from "./cli.ts";

/** Runs the CLI; the process's stdio unless `io` is given. */
export function main(argv: string[], io?: CliIo): Promise<number> {
  return runCli(
    argv,
    io ?? {
      cwd: process.cwd(),
      stdout: (text) => process.stdout.write(text),
      stderr: (text) => process.stderr.write(text),
      stdin: process.stdin,
      stdoutStream: process.stdout,
    },
  );
}

/** Whether this module is the program (run directly, or through the bin's symlink). */
const isProgram = () => {
  try {
    return realpathSync(process.argv[1] ?? "") === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
};

if (isProgram()) {
  // Piped into a reader that stopped (`| head`): nothing more to say.
  process.stdout.on("error", (error: NodeJS.ErrnoException) => {
    if (error.code === "EPIPE") process.exit(0);
    throw error;
  });
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
