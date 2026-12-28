// The old site's addresses keep answering (statewalker/statewalker-root#575): it linked its pages
// as `<page>.html`, which the host serves only for `index.html`.
import { existsSync, readFileSync } from "node:fs";
import { expect, it } from "vitest";

const site = new URL("../", import.meta.url);
const { redirects } = JSON.parse(readFileSync(new URL("site.json", site), "utf8")) as {
  redirects: Record<string, string>;
};
const isPage = (path: string) =>
  [`content${path.replace(/\/$/, "")}.md`, `content${path}index.md`].some((file) =>
    existsSync(new URL(file, site)),
  );

it.each([
  "/components/fsm-multilayer.html",
  "/demo/coffee-machine.html",
  "/demo/index",
  "/demo/index.html",
  "/documentation/concepts/fsm-process-prompt.html",
  "/documentation/concepts/fsm-process-prompt.source.html",
  "/documentation/concepts/fsm-state-schema.html",
  "/documentation/concepts/fsm-state-validation.html",
  "/documentation/concepts/hierarchy.html",
  "/documentation/concepts/naming-conventions.html",
  "/documentation/contributing.html",
  "/documentation/core-library/api.html",
  "/documentation/core-library/getting-started.html",
  "/documentation/core-library/runner.html",
  "/documentation/core-library/serialization.html",
  "/documentation/core-library/tracing.html",
  "/introduction/installation.html",
  "/slides.html",
])("%s of the old site leads to a page", (old) => {
  expect(redirects[old]).toBeDefined();
  expect(isPage(redirects[old] as string)).toBe(true);
});
