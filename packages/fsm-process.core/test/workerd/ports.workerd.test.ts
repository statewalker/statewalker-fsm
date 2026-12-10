// The port suites of the durable-object adapters, run in workerd (Miniflare).
import { afterAll, beforeAll, describe, it } from "vitest";
import {
  clockSuite,
  type PortSuite,
  processLoaderSuite,
  runLockSuite,
} from "../../src/conformance/index.ts";
import { expectPassed, type Outcome, startWorkerd, type Workerd } from "./harness.ts";

let workerd: Workerd;
beforeAll(async () => {
  workerd = await startWorkerd();
});
afterAll(() => workerd?.dispose());

function inWorkerd<S>(suite: PortSuite<S>, adapter: string) {
  describe(`${suite.port} port: ${adapter} in workerd`, () => {
    for (const test of suite.tests) {
      it(test.name, async () => {
        expectPassed(await workerd.call<Outcome>("/port", { suite: suite.port, test: test.name }));
      });
    }
  });
}

inWorkerd(clockSuite, "alarmClock");
inWorkerd(runLockSuite, "durableObjectRunLock");
inWorkerd(processLoaderSuite, "workerLoaderProcessLoader");
