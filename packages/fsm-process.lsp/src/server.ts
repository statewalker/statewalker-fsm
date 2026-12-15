// The language server over any LSP connection: diagnostics from `validateLibrary`, the same
// validation the build and `fsm-process validate` run, and completion in charts.
import { type LibraryFiles, validateLibrary } from "@statewalker/fsm-process.core";
import {
  type Connection,
  type InitializeResult,
  TextDocumentSyncKind,
  TextDocuments,
} from "vscode-languageserver";
import { TextDocument } from "vscode-languageserver-textdocument";
import { completionsAt } from "./complete.ts";
import { diagnosticsOf } from "./diagnostics.ts";

/** What the server needs from where the library lives (the disk on Node: `nodeHost`). */
export type ServerHost = {
  /**
   * The library a document belongs to, and its path in it (`Travel/process.fsm.json`); undefined
   * when it is in no process folder.
   */
  locate(uri: string): Promise<{ root: string; file: string } | undefined>;
  /** The URI of a library file. */
  uriOf(root: string, file: string): string;
  /** The library's files as saved. */
  read(root: string): Promise<LibraryFiles>;
};

export type ServerOptions = {
  /** Milliseconds a library waits after an edit before it is validated again. */
  delay?: number;
};

/**
 * Serves FSM process definitions on `connection`: call before `connection.listen()`. Each edit,
 * save or file change validates the edited document's whole library (saved files, with every open
 * document's text laid over them) and publishes the diagnostics of each of its files.
 */
export function startServer(
  connection: Connection,
  host: ServerHost,
  { delay = 150 }: ServerOptions = {},
): void {
  const documents = new TextDocuments(TextDocument);
  const located = new Map<string, Promise<{ root: string; file: string } | undefined>>();
  const locate = (uri: string) => {
    let at = located.get(uri);
    if (!at) {
      at = host.locate(uri).catch(() => undefined);
      located.set(uri, at);
    }
    return at;
  };
  /** Per library: the files last published with diagnostics, and the files last read. */
  const published = new Map<string, Set<string>>();
  const lastFiles = new Map<string, LibraryFiles>();
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  const running = new Map<string, Promise<void>>();

  async function filesOf(root: string): Promise<LibraryFiles> {
    const files = await host.read(root);
    for (const doc of documents.all()) {
      const at = await locate(doc.uri);
      if (at?.root === root) files[at.file] = doc.getText();
    }
    lastFiles.set(root, files);
    return files;
  }

  async function validate(root: string) {
    try {
      const files = await filesOf(root);
      const byFile = diagnosticsOf(validateLibrary(files).issues, files);
      const before = published.get(root) ?? new Set<string>();
      for (const [file, diagnostics] of byFile)
        await connection.sendDiagnostics({ uri: host.uriOf(root, file), diagnostics });
      for (const file of before)
        if (!byFile.has(file))
          await connection.sendDiagnostics({ uri: host.uriOf(root, file), diagnostics: [] });
      published.set(root, new Set(byFile.keys()));
    } catch (e) {
      connection.console.error(
        `fsm-process: validating ${root} failed: ${(e as Error).stack ?? e}`,
      );
    }
  }

  /** Validates `root` once the edits settle; one validation of a library at a time. */
  function schedule(root: string) {
    clearTimeout(timers.get(root));
    timers.set(
      root,
      setTimeout(() => {
        timers.delete(root);
        const next = (running.get(root) ?? Promise.resolve()).then(() => validate(root));
        running.set(root, next);
      }, delay),
    );
  }

  const touched = async (uri: string) => {
    const at = await locate(uri);
    if (at) schedule(at.root);
  };

  connection.onInitialize(
    (): InitializeResult => ({
      capabilities: {
        textDocumentSync: { openClose: true, change: TextDocumentSyncKind.Incremental, save: true },
        completionProvider: { triggerCharacters: ['"'] },
      },
      serverInfo: { name: "fsm-process-lsp" },
    }),
  );
  documents.onDidChangeContent((e) => void touched(e.document.uri));
  documents.onDidSave((e) => void touched(e.document.uri));
  documents.onDidClose((e) => void touched(e.document.uri));
  connection.onDidChangeWatchedFiles(async (e) => {
    for (const change of e.changes) await touched(change.uri);
    for (const root of published.keys()) schedule(root);
  });
  connection.onCompletion(async ({ textDocument, position }) => {
    const doc = documents.get(textDocument.uri);
    const at = await locate(textDocument.uri);
    if (!doc || !at) return [];
    const files = {
      ...(lastFiles.get(at.root) ?? (await filesOf(at.root))),
      [at.file]: doc.getText(),
    };
    return completionsAt(files, at.file, doc.offsetAt(position));
  });
  connection.onShutdown(() => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
  });
  documents.listen(connection);
}
