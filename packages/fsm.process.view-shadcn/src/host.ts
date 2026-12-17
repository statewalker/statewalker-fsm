// What the explorer needs from its host beside the explorer's own connection: a connection to a
// run's state views (to answer its requests), and the bytes of files over that connection.

import { type EngineConnection, fileTransfersClient } from "@statewalker/fsm.process";
import type { Port } from "@statewalker/webrun-views";
import type { FileFunctions } from "@statewalker/webrun-views-react";
import { createContext } from "react";

/** A connection to one run's state views. */
export type RunConnection = {
  /** The A2UI port of the run's views (`views.connect` on the engine's side). */
  port: Port;
  /** The file functions over the same connection (see {@link transferFiles}). */
  files?: FileFunctions;
  /** Closes the connection. */
  close?(): void;
};

/** A folder opened as one archive: its file name and media type, and its bytes as they come. */
export type OpenedArchive = { name: string; type: string; content: AsyncIterable<Uint8Array> };

/** The formats a folder downloads in. */
export type ArchiveFormat = "zip" | "tar.gz";

/**
 * The file name the engine gives a folder's archive (`<run>-<instance>[-<path…>][-<stamp>].<format>`),
 * to suggest it before the archive is opened (the save picker comes first, `saveStream`).
 */
export function archiveFileName(
  run: string,
  folder: { scope: string; path?: string; at?: string },
  format: ArchiveFormat,
): string {
  const name = [run, folder.scope, ...(folder.path ? folder.path.split("/") : [])].join("-");
  return `${name}${folder.at ? `-${folder.at}` : ""}.${format}`;
}

export type ExplorerHost = {
  /** Connects to a run's state views, as the explorer's actor. */
  connectRun(run: string): RunConnection;
  /**
   * Opens a folder of a run by its run folder URI (`run:<instance>`, `run:<instance>/data/…`,
   * `?at=` for a history entry) as one archive, streamed (statewalker-root#649). Absent, the
   * explorer offers no downloads.
   */
  openArchive?(run: string, uri: string, format: ArchiveFormat): Promise<OpenedArchive>;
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
    async openArchive(run, uri, format) {
      // A connection of its own, closed once the archive is read (or reading it stops).
      const port = connection.views(run);
      const client = fileTransfersClient(port);
      const close = () => {
        client.close();
        port.close();
      };
      try {
        const { archive, content } = await client.openArchive(uri, { format });
        return {
          name: archive.name,
          type: archive.type,
          content: (async function* () {
            try {
              yield* content;
            } finally {
              close();
            }
          })(),
        };
      } catch (error) {
        close();
        throw error;
      }
    },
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
