// A Worker Loader isolate answers a handler's form, action, job and spawn from source generated
// from the engine's own functions. This checks the generated answers equal the engine's, also from
// a minified build re-bundled with esbuild's keepNames (wrangler's default).
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";
import * as here from "../../src/core/context-runtime.ts";
import { openRequest } from "../../src/core/forms.ts";
import { jobIdentity } from "../../src/core/job-records.ts";
import { spawnJob } from "../../src/core/spawn-jobs.ts";

type Api = { contextRuntimeSource(): string };
const entry = fileURLToPath(new URL("../../src/core/context-runtime.ts", import.meta.url));
const toUrl = (code: string) =>
  `data:text/javascript;base64,${Buffer.from(code).toString("base64")}`;

async function builtApi(options: { minify: boolean; keepNames: boolean }): Promise<Api> {
  const out = await build({
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: "esm",
    platform: "neutral",
    logLevel: "silent",
    // The workspace's packages from their sources (no build needed).
    conditions: ["source"],
    ...options,
  });
  return import(/* @vite-ignore */ toUrl(out.outputFiles[0].text));
}

const spec = {
  kind: "questions",
  message: "Describe it",
  deadline: "1h",
  onExpiry: "default",
  default: { title: "none" },
  schema: { type: "object", properties: { title: { type: "string" } }, required: ["title"] },
} as const;

function check(api: Api) {
  const localAnswers = new Function(`${api.contextRuntimeSource()}\nreturn localAnswers;`)();
  const spawned = spawnJob({ process: "P", parameters: { b: 1, a: 2 } });
  const data = {
    forms: {},
    actions: {},
    asks: { details: spec },
    deadlines: { details: 3_600_000 },
    jobs: {
      notify: {
        identity: jobIdentity({ kind: "notify", input: { to: "ann" } }),
        view: { status: "done", outcome: "msg-ann" },
      },
      child: { identity: jobIdentity(spawned), view: { status: "pending" } },
    },
  };
  const local = localAnswers(data, "Open");
  // The envelope: the engine's, with its deadline from the call's time.
  const overrides = { message: "Now", display: "**hi**" };
  expect(local.form("details", overrides, 1_000)).toEqual(
    openRequest("details", spec as never, overrides, 1_000 + 3_600_000),
  );
  // Opened once: the same envelope again.
  expect(local.form("details", { message: "other" }, 5_000).message).toBe("Now");
  expect(() => local.form("nope", undefined, 0)).toThrow(/does not declare in its asks/);
  expect(() => local.form("details2", undefined, 0)).toThrow(/does not declare/);
  const bad = localAnswers({ ...data, forms: {} }, "Open");
  expect(() => bad.form("details", { display: [{ kind: "x" }] }, 0)).toThrow(/display block 0/);
  // The offer rule.
  expect(local.action("go", { label: "Go" })).toEqual({ label: "Go" });
  expect(local.action("go", { label: "Again" })).toEqual({ label: "Again" });
  // Jobs: the recorded view for the same identity (key order aside), pending otherwise.
  expect(local.job("notify", { kind: "notify", input: { to: "ann" } })).toEqual({
    status: "done",
    outcome: "msg-ann",
  });
  expect(local.job("notify", { kind: "notify", input: { to: "bob" } })).toEqual({
    status: "pending",
  });
  expect(local.spawn("child", { process: "P", parameters: { a: 2, b: 1 } })).toEqual({
    status: "pending",
  });
}

describe("the generated context runtime", () => {
  it("answers as the engine does, from the module as it is", () => check(here));
  for (const minify of [false, true]) {
    for (const keepNames of [false, true]) {
      it(`works from a build (minify ${minify}, keepNames ${keepNames})`, async () =>
        check(await builtApi({ minify, keepNames })));
    }
  }
});
