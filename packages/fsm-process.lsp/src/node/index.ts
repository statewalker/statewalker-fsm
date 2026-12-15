// The Node entry: the server's host over the disk, and the server on stdio.
import { createConnection } from "vscode-languageserver/node";
import { startServer } from "../server.ts";
import { nodeHost } from "./host.ts";

export { libraryRootOf, nodeHost } from "./host.ts";

/** Starts the server on the process's stdin and stdout. */
export function listenOnStdio(): void {
  const connection = createConnection(process.stdin, process.stdout);
  startServer(connection, nodeHost());
  connection.listen();
}
