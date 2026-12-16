// `@statewalker/fsm.process-lsp`: a Language Server Protocol server for FSM process definitions.
// The portable part: issues to diagnostics, completion, and the server over any LSP connection. The
// Node host (the library on disk) and the stdio executable are in `./node`.

export { completionsAt } from "./complete.ts";
export { DIAGNOSTIC_SOURCE, diagnosticsOf } from "./diagnostics.ts";
export { type IssueLocation, locateIssue } from "./locate.ts";
export { type ServerHost, startServer } from "./server.ts";
