#!/usr/bin/env node
// `fsm-process-dap`: the stdio debug adapter. An IDE starts it and speaks DAP on its stdin and
// stdout; stdout carries protocol messages only, so diagnostics go to stderr.
import { nodeConnector } from "./node.ts";
import { serveDap } from "./serve.ts";

const served = serveDap(process.stdin, process.stdout, nodeConnector());
process.stdin.on("end", () => {
  void served.close().finally(() => process.exit(0));
});
process.on("uncaughtException", (error) => {
  process.stderr.write(`fsm-process-dap: ${error.stack ?? error.message}\n`);
});
