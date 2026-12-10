// PROTOTYPE (#687, triggers). The Worker Loader isolate's main module: the process's triggers and
// the evaluation function. One RPC per evaluation; a tracked trigger's reads come back to the
// engine through the `reader` stub, one RPC per read. Nothing outlives the call.
import { WorkerEntrypoint } from "cloudflare:workers";
import { triggers } from "../sample.ts";
import { type EvalInput, evaluateTrigger, type Reader } from "../triggers.ts";

export default class extends WorkerEntrypoint {
  describe() {
    return Object.fromEntries(
      Object.entries(triggers).map(([name, d]) => [name, { kind: d.kind, watch: d.watch }]),
    );
  }
  evaluate(name: string, input: EvalInput, reader?: Reader) {
    return evaluateTrigger(triggers[name], { ...input, reader });
  }
}
