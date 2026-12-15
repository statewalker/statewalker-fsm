// Which command starts the debug adapter: the `fsmProcess.adapter` setting (a script run with
// `fsmProcess.node`), else the workspace folder's installed `@statewalker/fsm-process.dap`.
// Kept apart from the VS Code API so the tests run without VS Code.

/** The script of the adapter inside a workspace folder's `node_modules`. */
export const INSTALLED_ADAPTER = "node_modules/@statewalker/fsm-process.dap/dist/bin.js";

export type AdapterSettings = { adapter?: string; node?: string };

export type AdapterCommand = { command: string; args: string[]; cwd?: string };

/** No adapter to run: what the person should do. */
export class AdapterNotFound extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdapterNotFound";
  }
}

const join = (folder: string, path: string) => `${folder.replace(/[\\/]+$/, "")}/${path}`;

const isAbsolute = (path: string) => /^([\\/]|[A-Za-z]:[\\/])/.test(path);

export function adapterCommand(
  settings: AdapterSettings,
  folder: string | undefined,
  exists: (path: string) => boolean,
): AdapterCommand {
  const node = settings.node?.trim() || "node";
  const configured = settings.adapter?.trim();
  if (configured) {
    const script = isAbsolute(configured) || !folder ? configured : join(folder, configured);
    if (!exists(script))
      throw new AdapterNotFound(`the fsmProcess.adapter script ${script} does not exist`);
    return { command: node, args: [script], ...(folder ? { cwd: folder } : {}) };
  }
  if (folder) {
    const installed = join(folder, INSTALLED_ADAPTER);
    if (exists(installed)) return { command: node, args: [installed], cwd: folder };
  }
  throw new AdapterNotFound(
    "no FSM process debug adapter: install @statewalker/fsm-process.dap in the workspace " +
      "(npm install -D @statewalker/fsm-process.dap) or set fsmProcess.adapter",
  );
}
