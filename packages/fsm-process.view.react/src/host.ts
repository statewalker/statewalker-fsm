// What the explorer needs from its host beside the explorer's own connection: a connection to a
// run's state views (to answer its requests), and the bytes of files over that connection.

import { type EngineConnection, fileTransfersClient } from "@statewalker/fsm-process.core";
import type { Port } from "@statewalker/fsm-process.core/views";
import { createContext } from "react";
import type { FileFunctions } from "./view-renderer/index.ts";

/** A connection to one run's state views. */
export type RunConnection = {
  /** The A2UI port of the run's views (`views.connect` on the engine's side). */
  port: Port;
  /** The file functions over the same connection (see {@link transferFiles}). */
  files?: FileFunctions;
  /** Closes the connection. */
  close?(): void;
};

export type ExplorerHost = {
  /** Connects to a run's state views, as the explorer's actor. */
  connectRun(run: string): RunConnection;
};

export const ExplorerHostContext = createContext<ExplorerHost | undefined>(undefined);

/**
 * File functions over a run's views connection: the engine serves the bytes on the same port as
 * the views (`serveFileTransfers`), through webrun-rpc transfer streams.
 */
export function transferFiles(port: Parameters<typeof fileTransfersClient>[0]) {
  const client = fileTransfersClient(port);
  const files: FileFunctions = {
    async openFile({ uri }) {
      const { reference, content } = await client.openFile(uri);
      return { name: reference.name, type: reference.type, size: reference.size, content };
    },
    async uploadFile({ surfaceId, field, name, type, size }, blob) {
      const bytes = (async function* () {
        const reader = blob.stream().getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) return;
          yield value;
        }
      })();
      const staged = await client.uploadFile(
        { surface: surfaceId, field, name, type, size },
        bytes,
      );
      return { ...staged } as Record<string, unknown>;
    },
  };
  return { files, close: () => client.close() };
}

/**
 * The explorer's host over an engine connection (`workerConnection`, `webSocketConnection`): each
 * run's views and file transfers on the connection's port for the run.
 */
export function connectionHost(connection: EngineConnection): ExplorerHost {
  return {
    connectRun(run) {
      const port = connection.views(run);
      const transfers = transferFiles(port);
      return {
        port,
        files: transfers.files,
        close() {
          transfers.close();
          port.close();
        },
      };
    },
  };
}
