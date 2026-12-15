// The VS Code extension of FSM processes: the client of `@statewalker/fsm.process-lsp` (diagnostics
// and completion in process definitions, statewalker-root#648) and the debug type `fsm-process`,
// run by the stdio adapter `fsm-process-dap` of `@statewalker/fsm.process-dap`
// (statewalker-root#646). Neither holds logic of its own: each starts its server as a process.
import { existsSync } from "node:fs";
import * as vscode from "vscode";
import { LanguageClient, TransportKind } from "vscode-languageclient/node";
import { AdapterNotFound, adapterCommand } from "./adapter-command.ts";
import { DOCUMENT_SELECTOR, serverCommand, WATCHED_FILES } from "./options.ts";

export const DEBUG_TYPE = "fsm-process";

let client: LanguageClient | undefined;

class AdapterFactory implements vscode.DebugAdapterDescriptorFactory {
  createDebugAdapterDescriptor(
    session: vscode.DebugSession,
  ): vscode.ProviderResult<vscode.DebugAdapterDescriptor> {
    const settings = vscode.workspace.getConfiguration("fsmProcess", session.workspaceFolder);
    const folder = session.workspaceFolder?.uri.fsPath;
    try {
      const { command, args, cwd } = adapterCommand(
        { adapter: settings.get<string>("adapter"), node: settings.get<string>("node") },
        folder,
        existsSync,
      );
      return new vscode.DebugAdapterExecutable(command, args, cwd ? { cwd } : {});
    } catch (error) {
      if (error instanceof AdapterNotFound) void vscode.window.showErrorMessage(error.message);
      throw error;
    }
  }
}

/** The language client: started in a workspace with process definitions. */
async function startLanguageClient(context: vscode.ExtensionContext): Promise<void> {
  const { command, args, options } = serverCommand(
    vscode.workspace.getConfiguration("fsmProcess").get<string[]>("server.command"),
    (vscode.workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath),
  );
  const run = { command, args, options, transport: TransportKind.stdio } as const;
  client = new LanguageClient(
    "fsmProcess",
    "FSM process definitions",
    { run, debug: run },
    {
      documentSelector: DOCUMENT_SELECTOR,
      synchronize: { fileEvents: vscode.workspace.createFileSystemWatcher(WATCHED_FILES) },
    },
  );
  context.subscriptions.push(client);
  await client.start();
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  // The debugger first: a language server that cannot start must not take debugging down.
  context.subscriptions.push(
    vscode.debug.registerDebugAdapterDescriptorFactory(DEBUG_TYPE, new AdapterFactory()),
  );
  // As #380 activated it: a workspace with a process's chart or manifest.
  for (const { pattern } of DOCUMENT_SELECTOR) {
    if ((await vscode.workspace.findFiles(pattern, "**/node_modules/**", 1)).length) break;
    if (pattern === DOCUMENT_SELECTOR.at(-1)?.pattern) return;
  }
  try {
    await startLanguageClient(context);
  } catch (error) {
    void vscode.window.showErrorMessage(
      `FSM process definitions: the language server did not start: ${(error as Error).message}`,
    );
  }
}

export async function deactivate(): Promise<void> {
  await client?.stop();
  client = undefined;
}
