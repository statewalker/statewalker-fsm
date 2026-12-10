// The port suites of the conformance entry, run against the portable adapters.
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import { describe, it } from "vitest";
import {
  accessPolicySuite,
  clockSuite,
  processLoaderSuite,
  runStoreSuite,
} from "../src/conformance/index.ts";
import { filesRunStore, importLoader, manualClock, singleUserPolicy } from "../src/core/index.ts";
import { nodeBundler } from "../src/node/index.ts";

describe("clock port: manualClock", () => {
  for (const test of clockSuite.tests) {
    it(test.name, () => {
      const clock = manualClock(1_000);
      return test.run({ clock, advance: async (ms) => clock.advance(ms) });
    });
  }
});

describe("access policy port: singleUserPolicy", () => {
  for (const test of accessPolicySuite.tests) {
    it(test.name, () => {
      const user = { kind: "person" as const, id: "me" };
      return test.run({ policy: singleUserPolicy(user), allowed: user });
    });
  }
});

describe("process loader port: importLoader", () => {
  for (const test of processLoaderSuite.tests) {
    it(test.name, () =>
      test.run({
        bundler: nodeBundler(),
        loader: (bundles) => importLoader(async (hash) => bundles.get(hash)),
      }),
    );
  }
});

describe("run store port: filesRunStore over MemFilesApi", () => {
  for (const test of runStoreSuite.tests) {
    it(test.name, () => test.run({ runStore: filesRunStore(new MemFilesApi()) }));
  }
});
