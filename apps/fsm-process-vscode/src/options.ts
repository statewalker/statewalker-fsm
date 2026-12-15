// What the extension starts and which documents it sends: free of `vscode`, so it is tested alone.
import { existsSync } from "node:fs";
import { join } from "node:path";

/** The server's executable name (`@statewalker/fsm-process.lsp`'s bin). */
export const SERVER_BIN = "fsm-process-lsp";

/** The documents the server reads: a process folder's manifest and chart. */
export const DOCUMENT_SELECTOR = [
  { scheme: "file", language: "json", pattern: "**/process.fsm.json" },
  { scheme: "file", language: "json", pattern: "**/process.json" },
];

/**
 * The files whose changes the server hears of (a library's other definition files: code,
 * prompts, surfaces, migrations), so it validates again when one changes on disk.
 */
export const WATCHED_FILES = "**/*.{json,ts,js,mjs,md}";

/**
 * The command that starts the server on stdio: the configured one when set, else the first
 * workspace folder's `node_modules/.bin/fsm-process-lsp`, else `fsm-process-lsp` on the PATH.
 */
export function serverCommand(
  configured: readonly string[] | undefined,
  workspaceFolders: readonly string[],
  exists: (path: string) => boolean = existsSync,
): { command: string; args: string[] } {
  if (configured?.length) {
    const [command, ...args] = configured;
    return { command: command as string, args };
  }
  const bin = process.platform === "win32" ? `${SERVER_BIN}.cmd` : SERVER_BIN;
  for (const folder of workspaceFolders) {
    const local = join(folder, "node_modules", ".bin", bin);
    if (exists(local)) return { command: local, args: ["--stdio"] };
  }
  return { command: bin, args: ["--stdio"] };
}
