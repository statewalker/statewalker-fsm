// The port suites of the durable-object adapters, run in workerd (Miniflare).
import { afterAll, beforeAll, describe, it } from "vitest";
import {
  clockSuite,
  type PortSuite,
  processLoaderSuite,
  runLockSuite,
  runStoreSuite,
} from "../../src/conformance/index.ts";
import { archiveStoreContract } from "../durable-object/archive-store-contract.ts";
import { filesContract } from "../durable-object/files-contract.ts";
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
inWorkerd(runStoreSuite, "sqlRunStore");

describe("sqlRunStore in workerd: the FilesApi contract", () => {
  for (const test of filesContract) {
    it(test.name, async () => {
      expectPassed(await workerd.call<Outcome>("/port", { suite: "files", test: test.name }));
    });
  }
});

describe("sqlRunStore in workerd: its storage", () => {
  for (const name of [
    "a new store over the same object reads what an earlier one wrote",
    "content no file points at is swept when a store opens",
    "a store refuses a newer layout version",
    "copies into an ancestor or of the root are refused, changing nothing",
  ]) {
    it(name, async () => {
      expectPassed(await workerd.call<Outcome>("/port", { suite: "sql store", test: name }));
    });
  }
});

// The archive stores of the Durable Object hosts (statewalker/statewalker-fsm#451): a folder of the
// object's own SQLite store, and an R2 bucket (Miniflare's local R2).
for (const kind of ["object", "r2"]) {
  describe(`the archive store in workerd: ${kind}`, () => {
    for (const test of archiveStoreContract) {
      it(test.name, async () => {
        expectPassed(
          await workerd.call<Outcome>("/port", {
            suite: `archive store: ${kind}`,
            test: test.name,
          }),
        );
      });
    }
  });
}
