// The `cellb-browser` runtime's shard worker (test/cellb-browser.ts): the project on CellB, its
// cells in SQLite WASM on OPFS, the Worker Loader's Workers each in an isolate worker of their own.
import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import { serveProjectShard } from "@statewalker/cellb/browser";

serveProjectShard({
  sqlite3: () =>
    sqlite3InitModule({ print() {}, printErr() {}, locateFile: () => "/__cellb/sqlite3.wasm" }),
  isolateScript: new URL("/__cellb/isolate.js", self.location.href),
});
