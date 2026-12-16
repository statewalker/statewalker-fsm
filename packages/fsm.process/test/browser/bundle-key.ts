// The key a bundler's input is recorded under (global-setup.ts) and looked up by in the browser
// (scale-sweep.browser.test.ts): the same input gives the same module.
import type { BundleInput } from "../../src/definitions/index.ts";

export const bundleKey = (input: BundleInput) => JSON.stringify(input);
