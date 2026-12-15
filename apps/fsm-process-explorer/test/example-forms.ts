// What both apps' examples tests share (statewalker-root#768, #769): the example library of
// fsm-process.core, the labels of its requests' fields, and answering a run's requests one by one
// in a Requests region, as a person would, from the example's scripted answers.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  type AnswerWrite,
  answerScriptPlayer,
  buildLibrary,
  decodeAnswerScript,
  type ProcessBundle,
  parseSurfaceId,
} from "@statewalker/fsm-process.core";
import { nodeBundler, readLibrary } from "@statewalker/fsm-process.core/node";
import { expect as baseExpect, type Locator, type Page } from "playwright/test";
import { exampleFile } from "../../../packages/fsm-process.core/examples/catalog.ts";
import { EXAMPLES_LIBRARY } from "./examples-library.ts";

export {
  EXAMPLES,
  type ExampleSpec,
  runsOn,
} from "../../../packages/fsm-process.core/examples/catalog.ts";
export { EXAMPLES_LIBRARY };

const expect = baseExpect.configure({ timeout: 20_000 });

/** The library as the engine builds it: what each process asks and starts with. */
export async function exampleBundles(): Promise<ProcessBundle[]> {
  const built = await buildLibrary(await readLibrary(EXAMPLES_LIBRARY), {
    bundler: nodeBundler(),
  });
  if (!built.valid) throw new Error(`the example library does not build: ${built.issues.length}`);
  return built.bundles;
}

type Schema = { properties?: Record<string, { title?: string }> };
type ChartState = { asks?: Record<string, { schema?: Schema }>; states?: ChartState[] };

/** The labels of the answer properties of every request the library declares, by property. */
export function labelsOf(bundles: ProcessBundle[]): Map<string, string> {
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

/** The title of a process's parameter, as its Start form labels it. */
export function parameterTitle(bundles: ProcessBundle[], process: string, name: string): string {
  const manifest = bundles.find((b) => b.manifest.name === process)?.manifest as
    | { parameters?: Schema }
    | undefined;
  return manifest?.parameters?.properties?.[name]?.title ?? name;
}

/** A field's accessible name: its label, with the star of a required one. */
const named = (label: string) =>
  new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\*?$`);

/** Fills a request's form as a person would, and submits or declines it. */
export async function fillRequest(card: Locator, write: AnswerWrite, label: Map<string, string>) {
  if (write.action === "decline") {
    await card.getByLabel(/Reason/).fill(write.reason);
    await card.getByRole("button", { name: "Decline" }).click();
    return;
  }
  for (const [name, value] of Object.entries(write.value)) {
    const title = label.get(name) ?? name;
    if (typeof value === "boolean") {
      await card.getByRole("checkbox", { name: title }).setChecked(value);
      continue;
    }
    // Wait for the field before deciding how to answer it: a card's controls render after the
    // card, and a choice's fieldset can be there before its radio buttons are (#308).
    const field = card.getByLabel(named(title));
    await expect(field).toBeVisible();
    if ((await field.getAttribute("role")) === "radiogroup") {
      // the radio of that value: a native input or a Radix radio button (role radio, value)
      await field
        .getByRole("radio")
        .and(field.locator(`[value="${String(value)}"]`))
        .check();
    } else await field.fill(String(value));
  }
  await card.getByRole("button", { name: "Submit" }).click();
}

/**
 * Answers the requests of the run shown, as they open in `requests`, from the example's scripted
 * answers, until none is left.
 */
export async function answerAll(
  page: Page,
  requests: Locator,
  example: string,
  bundles: ProcessBundle[],
): Promise<void> {
  const label = labelsOf(bundles);
  const script = decodeAnswerScript(
    await readFile(join(EXAMPLES_LIBRARY, exampleFile(example, "answers")), "utf8"),
  );
  const player = answerScriptPlayer(script);
  while (player.remaining().length > 0) {
    // The open requests, as the panel shows them: one surface per request.
    await expect(requests.locator("section[data-surface]").first()).toBeVisible();
    const ids = await requests
      .locator("section[data-surface]")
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
    const card = requests.locator(`section[data-surface="${next.request.surface}"]`);
    await fillRequest(card, next.write, label);
    await expect(card).toHaveCount(0);
  }
}
