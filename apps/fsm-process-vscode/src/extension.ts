// The VS Code extension (statewalker-root#646): the debug type `fsm-process`, run by the stdio
// adapter `fsm-process-dap` (@statewalker/fsm-process.dap) as a separate Node process. The
// extension holds no debugger logic of its own.
import { existsSync } from "node:fs";
import * as vscode from "vscode";
import { AdapterNotFound, adapterCommand } from "./adapter-command.ts";

export const DEBUG_TYPE = "fsm-process";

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

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.debug.registerDebugAdapterDescriptorFactory(DEBUG_TYPE, new AdapterFactory()),
  );
}

export function deactivate(): void {}
