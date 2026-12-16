// What the extension starts and which documents it sends: free of `vscode`, so it is tested alone.
import { existsSync } from "node:fs";
import { join } from "node:path";

/** The server's executable name (`@statewalker/fsm.process-lsp`'s bin). */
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

/** How the extension starts the server: an executable, its arguments, and spawn options. */
export type ServerCommand = { command: string; args: string[]; options?: { shell: true } };

/**
 * The command that starts the server on stdio: the configured one when set, else the first
 * workspace folder's `node_modules/.bin/fsm-process-lsp`, else `fsm-process-lsp` on the PATH. On
 * Windows those are `.cmd` shims, which Node spawns only through a shell (since 20.12.2), so they
 * run with `shell: true`, quoted for paths with spaces.
 */
export function serverCommand(
  configured: readonly string[] | undefined,
  workspaceFolders: readonly string[],
  exists: (path: string) => boolean = existsSync,
  platform: NodeJS.Platform = process.platform,
): ServerCommand {
  if (configured?.length) {
    const [command, ...args] = configured;
    return { command: command as string, args };
  }
  const windows = platform === "win32";
  const bin = windows ? `${SERVER_BIN}.cmd` : SERVER_BIN;
  const local = workspaceFolders
    .map((folder) => join(folder, "node_modules", ".bin", bin))
    .find((path) => exists(path));
  const command = local ?? bin;
  return windows
    ? { command: `"${command}"`, args: ["--stdio"], options: { shell: true } }
    : { command, args: ["--stdio"] };
}
