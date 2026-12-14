// The `cellb-browser` runtime's shard worker (test/cellb-browser.ts): the project on CellB, its
// cells in SQLite WASM on OPFS, the Worker Loader's Workers each in an isolate worker of their own.
import sqlite3InitModule from "@sqlite.org/sqlite-wasm";
import { serveProjectShard } from "@statewalker/cellb/browser";
import { TAB_FILES, tabPath } from "./site.ts";

serveProjectShard({
  sqlite3: () =>
    sqlite3InitModule({
      print() {},
      printErr() {},
      locateFile: () => tabPath(TAB_FILES.sqliteWasm),
    }),
  isolateScript: new URL(tabPath(TAB_FILES.isolate), self.location.href),
});
