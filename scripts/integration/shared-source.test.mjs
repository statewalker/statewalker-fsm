// node --test scripts/integration/*.test.mjs: the integration job's swap of statewalker-shared's pinned
// packages for the ones packed from a checkout (shared-source.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { sharedClosure, withSharedOverrides } from "./shared-source.mjs";

const workspace = `packages:
  - "packages/*"

catalog:
  "@statewalker/shared-views": git+https://github.com/statewalker/statewalker-shared.git#abc&path:/packages/shared-views
  react: ^19.3.1

overrides:
  # shared-views (from source) names it as \`workspace:^\`.
  "@statewalker/shared-views>@statewalker/shared-baseclass": ^0.1.6
  "@statewalker/shared-views-react>react": ^19.3.1
  "@statewalker/shared-views-react>@statewalker/shared-views": git+https://example/x
  "esbuild@>=0.27.3 <0.28.1": ^0.28.1
`;

test("every pinned shared package is replaced by its tarball, and the pins of their dependencies go", () => {
  const out = withSharedOverrides(workspace, {
    "@statewalker/shared-views": "/t/views.tgz",
    "@statewalker/shared-views-react": "/t/react.tgz",
    "@statewalker/shared-baseclass": "/t/base.tgz",
  });
  const overrides = out.slice(out.indexOf("overrides:"));
  assert.match(overrides, /^ {2}"@statewalker\/shared-views": file:\/t\/views\.tgz$/m);
  assert.match(overrides, /^ {2}"@statewalker\/shared-views-react": file:\/t\/react\.tgz$/m);
  assert.match(overrides, /^ {2}"@statewalker\/shared-baseclass": file:\/t\/base\.tgz$/m);
  assert.doesNotMatch(out, /shared-views>@statewalker\/shared-baseclass/);
  assert.doesNotMatch(out, /shared-views-react>@statewalker\/shared-views/);
  // Pins of outside packages stay, so the packages resolve what the release will.
  assert.match(out, /"@statewalker\/shared-views-react>react": \^19\.3\.1/);
  assert.match(out, /"esbuild@>=0\.27\.3 <0\.28\.1": \^0\.28\.1/);
  // The catalog is left alone: overrides win over it.
  assert.match(out, /catalog:\n {2}"@statewalker\/shared-views": git\+https/);
});

test("a workspace without overrides gets the section", () => {
  const out = withSharedOverrides('packages:\n  - "packages/*"\n', {
    "@statewalker/shared-views": "/t/views.tgz",
  });
  assert.match(out, /\noverrides:\n {2}"@statewalker\/shared-views": file:\/t\/views\.tgz\n/);
});

test("no package to replace is an error, not a silent pass on the pinned commit", () => {
  assert.throws(() => withSharedOverrides(workspace, {}), /no statewalker-shared package/);
});

test("the closure holds what the workspace names and their statewalker-shared dependencies", () => {
  const manifests = [
    { name: "@statewalker/shared-baseclass", dependencies: {} },
    { name: "@statewalker/shared-logger", dependencies: {} },
    {
      name: "@statewalker/shared-views",
      dependencies: { "@statewalker/shared-baseclass": "workspace:^" },
    },
    {
      name: "@statewalker/shared-views-react",
      dependencies: { "@statewalker/shared-views": "workspace:^", react: "catalog:" },
      peerDependencies: { react: "^19" },
    },
  ];
  assert.deepEqual(sharedClosure(workspace, manifests), [
    "@statewalker/shared-baseclass",
    "@statewalker/shared-views",
    "@statewalker/shared-views-react",
  ]);
});

test("a package the workspace names that the checkout lacks is an error, not a silent pass on its pin", () => {
  const manifests = [{ name: "@statewalker/shared-views", dependencies: {} }];
  assert.throws(
    () =>
      sharedClosure('  "@statewalker/shared-views": x\n  "@statewalker/shared-x": y\n', manifests),
    /@statewalker\/shared-x/,
  );
});
