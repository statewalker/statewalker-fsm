// Datalog: a local copy of @statewalker/webrun-datalog (statewalker-root#647), the engine
// extracted from webrun-biscuit. The package is not published yet and fsm's CI installs
// `@statewalker/*` from npm, so the sources are copied here, imports rewritten to `.ts` and
// nothing else changed; once it is published this module gives way to the dependency.
// See modules.json for what may import it.
export * from "./database.ts";
export * from "./datalog.ts";
export * from "./parser.ts";
