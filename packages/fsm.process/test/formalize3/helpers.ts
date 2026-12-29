import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  compile,
  loadModel,
} from "../../docs/from-description-to-run/formalize3/compiler/compile.ts";
import * as E from "../../docs/from-description-to-run/formalize3/compiler/explore-entry.ts";
import type { Model } from "../../docs/from-description-to-run/formalize3/compiler/model.ts";
import { type LibraryValidation, validateLibrary } from "../../src/definitions/index.ts";

const talkFile = fileURLToPath(
  new URL(
    "../../docs/from-description-to-run/formalize3/examples/talk/model.json",
    import.meta.url,
  ),
);

/** A fresh copy of the worked example's model (docs/…/formalize3/examples/talk). */
export function talkModel(): Model {
  const { model, problems } = loadModel(talkFile);
  if (!model || problems.length) throw new Error(`the talk example: ${problems.join("; ")}`);
  return model;
}

export type Compiled = Awaited<ReturnType<typeof compile>> & {
  /** What the engine's own validator says of the compiled library. */
  validation: LibraryValidation;
  /** A generated JSON file, parsed. */
  // biome-ignore lint/suspicious/noExplicitAny: generated JSON of any shape
  read(path: string): any;
  /** The generated paths by name. */
  // biome-ignore lint/suspicious/noExplicitAny: generated JSON of any shape
  paths: Record<string, any>;
};

let cache: string | undefined;
/** Removes the bundle of the engine's table functions the compiler's replay made. */
export function dropCache() {
  if (cache) rmSync(cache, { recursive: true, force: true });
  cache = undefined;
}

/** Compiles a model and validates the library with the engine, with nothing written but the cache. */
export async function compiled(model: Model): Promise<Compiled> {
  cache ??= mkdtempSync(join(tmpdir(), "formalize3-"));
  const out = await compile(model, cache, "source.md");
  const library = Object.fromEntries(
    Object.entries(out.files)
      .filter(([path]) => path.startsWith("processes/"))
      .map(([path, text]) => [path.slice("processes/".length), text]),
  );
  const read = (path: string) => JSON.parse(out.files[path]);
  const paths = Object.fromEntries(
    Object.keys(out.files)
      .filter((path) => path.startsWith("paths/"))
      .map((path) => [path.slice("paths/".length, -".json".length), read(path)]),
  );
  return { ...out, validation: validateLibrary(library), read, paths };
}

/** The leaf of a compiled chart with this key. */
// biome-ignore lint/suspicious/noExplicitAny: a chart as authored
export function leaf(chart: any, key: string): any {
  if (chart.key === key) return chart;
  for (const s of chart.states ?? []) {
    const found = leaf(s, key);
    if (found) return found;
  }
  return undefined;
}

// biome-ignore lint/suspicious/noExplicitAny: the engine's records and answers
type Any = any;

/** A compiled library's root process, run on the real engine in memory; the clock moves only as told. */
export async function onEngine(files: Record<string, string>, person: string, parameters: Any) {
  const DAY = 86_400_000;
  const library = Object.fromEntries(
    Object.entries(files).flatMap(([k, v]) =>
      k.startsWith("processes/") ? [[k.slice("processes/".length), v]] : [],
    ),
  );
  const root = JSON.parse(files["model.json"]).processes[0].name;
  const built: Any = await E.buildLibrary(library, { bundler: E.nodeBundler() });
  const errors = built.issues.filter((i: Any) => i.severity === "error");
  if (errors.length) throw new Error(errors.map((i: Any) => i.message).join("\n"));
  const bundles = new Map<string, Any>(built.bundles.map((x: Any) => [x.manifest.hash, x]));
  const first = built.bundles.find((x: Any) => x.manifest.name === root);
  const start = Date.parse("2030-01-07T08:00:00Z");
  const clock = E.manualClock(start);
  const runStore = E.filesRunStore(new E.QuickFiles());
  const history = E.createHistory(runStore, { vcs: E.webrunVcs({ reflog: false }) });
  const actor = { kind: "person", id: person } as const;
  const engine = E.createEngine({
    runStore,
    clock,
    loader: E.importLoader(async (h: string) => bundles.get(h)),
    policy: E.singleUserPolicy(actor),
    extensions: [history.extension],
    hotSet: false,
  });
  const run: Any = await engine.start({ process: first.manifest.hash, actor, parameters });
  const data: Any = engine.data(run.id);
  let end: { event: string; day: number } | undefined;
  run.finished.then((x: Any) => {
    end = { event: x.event, day: (clock.now() - start) / DAY };
  });
  const rest = async () => {
    for (let quiet = 0, last = -1; quiet < 4; ) {
      await history.settled(run.id);
      await new Promise((r) => setTimeout(r, 0));
      const now = engine.working?.(run.id).length ?? 0;
      quiet = now === 0 && last === 0 ? quiet + 1 : 0;
      last = now;
    }
  };
  await rest();
  return {
    end: () => end,
    /** The open requests: instance and record. */
    open: (): Any[] =>
      data
        .list()
        .filter(({ record: r }: Any) => r.type === "request" && r.request.status === "open"),
    /** Answers a request; "decline" declines it, null leaves it. */
    async answer({ instance, record }: Any, value: Any) {
      if (value === null) return undefined;
      const outcome = await data.answer(
        { instance, state: record.state, key: record.key },
        value === "decline"
          ? { action: "decline", reason: "Not yet." }
          : { action: "accept", value },
        actor,
      );
      await rest();
      return outcome;
    },
    /** Lets time pass until this day since the start, timer by timer. */
    async until(day: number) {
      const to = start + day * DAY;
      while (!end && clock.alarm !== undefined && clock.alarm <= to) {
        clock.set(clock.alarm);
        await rest();
      }
      if (!end) clock.set(to);
      await rest();
    },
  };
}
