// The example processes of fsm-process.core (statewalker-root#769) in the explorer: built with that
// library, each example is started from the library and answered request by request in the run's
// Requests panel, as a person would, from its scripted answers, until the run ends. Its agent
// states play their scripted stand-ins in the Worker's engine.
import { mkdtemp, readFile, rm } from "node:fs/promises";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  type AnswerWrite,
  answerScriptPlayer,
  buildLibrary,
  decodeAnswerScript,
  type ProcessBundle,
  parseSurfaceId,
} from "@statewalker/fsm-process.core";
import { nodeBundler, readLibrary } from "@statewalker/fsm-process.core/node";
import {
  type Browser,
  expect as baseExpect,
  chromium,
  type Locator,
  type Page,
} from "playwright/test";
import { afterAll, beforeAll, describe, it } from "vitest";
import {
  EXAMPLES,
  type ExampleSpec,
  exampleFile,
} from "../../../packages/fsm-process.core/examples/catalog.ts";
// @ts-expect-error: a plain ES module without declarations
import { build, serve } from "../build.mjs";

const expect = baseExpect.configure({ timeout: 20_000 });
const library = fileURLToPath(
  new URL("../../../packages/fsm-process.core/examples/processes", import.meta.url),
);

let browser: Browser;
let server: Server;
let url: string;
let outdir: string;
/** The library as the engine builds it: what each process asks and starts with. */
let bundles: ProcessBundle[];
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
  const built = await buildLibrary(await readLibrary(library), { bundler: nodeBundler() });
  if (!built.valid) throw new Error(`the example library does not build: ${built.issues.length}`);
  bundles = built.bundles;
  outdir = await mkdtemp(join(tmpdir(), "fsm-explorer-examples-"));
  await build({ outdir, library });
  ({ server, url } = await serve(outdir));
  browser = await chromium.launch();
  // One page for every example (CI's per-test budget, about 2 s): the engine starts cold once,
  // here, and each test starts its run from the library of the same page.
  page = await (await browser.newContext()).newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(url);
  await expect(page.getByRole("complementary", { name: "Library" })).toBeVisible();
});

afterAll(async () => {
  await page?.context().close();
  await browser?.close();
  server?.close();
  await rm(outdir, { recursive: true, force: true });
});

type Schema = { properties?: Record<string, { title?: string }> };
type ChartState = { asks?: Record<string, { schema?: Schema }>; states?: ChartState[] };

/** The labels of the answer properties of every request the library declares, by property. */
function labels(): Map<string, string> {
  const out = new Map([
    ["decision", "Decision"],
    ["comment", "Comment"],
    ["choice", "Choice"],
    ["other", "Other"],
  ]);
  const walk = (state: ChartState) => {
    for (const ask of Object.values(state.asks ?? {})) {
      for (const [name, p] of Object.entries(ask.schema?.properties ?? {})) {
        out.set(name, p.title ?? name);
      }
    }
    for (const child of state.states ?? []) walk(child);
  };
  for (const bundle of bundles) walk(bundle.chart as ChartState);
  return out;
}

/** A field's accessible name: its label, with the star of a required one. */
const named = (label: string) =>
  new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\*?$`);

/** Fills a request's form as a person would, and submits or declines it. */
async function fill(card: Locator, write: AnswerWrite, label: Map<string, string>) {
  if (write.action === "decline") {
    await card.getByLabel(/Reason/).fill(write.reason);
    await card.getByRole("button", { name: "Decline" }).click();
    return;
  }
  for (const [name, value] of Object.entries(write.value)) {
    const radio = card.locator(`input[type=radio][value="${String(value)}"]`);
    if (typeof value === "string" && (await radio.count()) > 0) await radio.check();
    else if (typeof value === "boolean") {
      await card.getByRole("checkbox", { name: label.get(name) ?? name }).setChecked(value);
    } else await card.getByLabel(named(label.get(name) ?? name)).fill(String(value));
  }
  await card.getByRole("button", { name: "Submit" }).click();
}

/** Starts `spec` from the library, with its parameters filled in the Start form. */
async function start(page: Page, spec: ExampleSpec) {
  const side = page.getByRole("complementary", { name: "Library" });
  await side.getByRole("button", { name: `Start ${spec.name}`, exact: true }).click();
  const manifest = bundles.find((b) => b.manifest.name === spec.name)?.manifest as
    | { parameters?: Schema }
    | undefined;
  for (const [name, value] of Object.entries(spec.parameters ?? {})) {
    const title = manifest?.parameters?.properties?.[name]?.title ?? name;
    await side.getByLabel(new RegExp(title)).fill(String(value));
  }
  await side.getByRole("button", { name: "Start", exact: true }).click();
}

describe("the examples in the explorer", () => {
  for (const spec of EXAMPLES) {
    it(`${spec.name} (${spec.kind}) runs to its end, answered in the Requests panel`, async () => {
      {
        await start(page, spec);
        const run = page.getByRole("main", { name: "Run" });
        await expect(run.getByTestId("run-status")).toHaveText("running");
        const requests = run.getByRole("region", { name: "Requests" });
        const label = labels();
        const script = decodeAnswerScript(
          await readFile(join(library, exampleFile(spec.name, "answers")), "utf8"),
        );
        const player = answerScriptPlayer(script);
        const status = run.getByTestId("run-status");
        while (player.remaining().length > 0) {
          // The open requests, as the panel shows them: one surface per request.
          await expect(requests.locator("section.sw-surface[data-surface]").first()).toBeVisible();
          const ids = await requests
            .locator("section.sw-surface[data-surface]")
            .evaluateAll((els) => els.map((e) => e.getAttribute("data-surface") as string));
          const open = ids.flatMap((surface) => {
            const at = parseSurfaceId(surface);
            return at ? [{ ...at, surface }] : [];
          });
          const next = player.next(open);
          if (!next) {
            // Nothing scripted is open yet (an agent at work, a child starting): look again.
            await page.waitForTimeout(100);
            continue;
          }
          const card = requests.locator(
            `section.sw-surface[data-surface="${next.request.surface}"]`,
          );
          await fill(card, next.write, label);
          await expect(card).toHaveCount(0);
        }
        await expect(status).toHaveText(spec.ends.status);
        baseExpect(errors).toEqual([]);
      }
    });
  }
});
