// The VS Code client of `@statewalker/fsm-process.lsp`: starts the server on stdio for the
// workspace's process definitions.
import { type ExtensionContext, workspace } from "vscode";
import { LanguageClient, TransportKind } from "vscode-languageclient/node";
import { DOCUMENT_SELECTOR, serverCommand, WATCHED_FILES } from "./options.ts";

let client: LanguageClient | undefined;

export async function activate(context: ExtensionContext): Promise<void> {
  const { command, args, options } = serverCommand(
    workspace.getConfiguration("fsmProcess").get<string[]>("server.command"),
    (workspace.workspaceFolders ?? []).map((f) => f.uri.fsPath),
  );
  const run = { command, args, options, transport: TransportKind.stdio } as const;
  client = new LanguageClient(
    "fsmProcess",
    "FSM process definitions",
    { run, debug: run },
    {
      documentSelector: DOCUMENT_SELECTOR,
      synchronize: { fileEvents: workspace.createFileSystemWatcher(WATCHED_FILES) },
    },
  );
  context.subscriptions.push(client);
  await client.start();
}

export async function deactivate(): Promise<void> {
  await client?.stop();
  client = undefined;
}
