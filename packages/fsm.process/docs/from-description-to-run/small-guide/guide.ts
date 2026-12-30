// One case, run by the engine: the small host around it. The outside comes in with `handle`; reading, writing, checking
// and sending go out through `act`; `records` is everything that is known. The same for every process.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { MemFilesApi } from "@statewalker/webrun-files-mem";
import {
  buildLibrary,
  createEngine,
  createHistory,
  filesRunStore,
  importLoader,
  manualClock,
  singleUserPolicy,
  webrunVcs,
} from "../../../src/index.ts";
import { nodeBundler } from "../../../src/node/index.ts";
import { FILES, type Records } from "./shared/rules.ts";

// biome-ignore lint/suspicious/noExplicitAny: plans and records are plain JSON
export type Json = any;
export type Act = (
  op: "read" | "write" | "check" | "send",
  input: Json,
  r: Records,
) => Promise<Json>;
export type Options = { act: Act; now: () => number; files?: Json; id?: string; bundles?: Json[] };

/** This folder; run.mjs says where it is, since it runs a bundle. */
export const HERE = process.env.SMALL_GUIDE ?? import.meta.dirname;

/** The processes as they lie on disk, the shared code copied into each: process code may import only its own files. */
function sources() {
  const at = join(HERE, "library");
  const files: Record<string, string> = {};
  for (const f of readdirSync(at, { recursive: true, encoding: "utf8" }))
    if (statSync(join(at, f)).isFile())
      files[relative(at, join(at, f))] = readFileSync(join(at, f), "utf8");
  const common = ["../../interwoven/parallel/kit/facts.ts", "shared/rules.ts", "shared/records.ts"];
  for (const p of readdirSync(at)) {
    for (const f of common)
      files[`${p}/lib/${f.split("/").at(-1)}`] = readFileSync(join(HERE, f), "utf8");
    // The engine wants a declared output of each leaf that has code (rule P4), and does not count shared facts as one.
    const chart = JSON.parse(files[`${p}/process.fsm.json`]);
    const fill = (s: Json) => {
      if (s.states) s.states.forEach(fill);
      else
        s.outputs ??= {
          variables: [{ name: "none", description: "Works on the records only.", required: false }],
        };
    };
    fill(chart);
    files[`${p}/process.fsm.json`] = JSON.stringify(chart);
  }
  return files;
}
let built: Promise<Json> | undefined;
export const library = () => {
  built ??= buildLibrary(sources(), { bundler: nodeBundler() }).then((b: Json) => {
    if (!b.valid)
      throw new Error(
        b.issues
          .map(
            (i: Json) =>
              `${i.severity} ${i.rule ?? i.code} ${i.process ?? ""} ${(i.path ?? []).join("/")}: ${i.message}`,
          )
          .join("\n"),
      );
    return b;
  });
  return built;
};
const actor = { kind: "service" as const, id: "guide" };

export async function openGuide({
  act,
  now,
  files = new MemFilesApi(),
  id,
  bundles: own,
}: Options) {
  const bundles = own ?? (await library()).bundles;
  const byHash = new Map(bundles.map((b: Json) => [b.manifest.hash, b]));
  const store = filesRunStore(files);
  const history = createHistory(store, { vcs: webrunVcs({ reflog: false }) });
  const clock = manualClock(now());
  let busy = 0;
  let over = false;
  const failed: string[] = [];
  const records = async (): Promise<Records> => {
    const r: Records = {};
    for (const f of FILES) {
      let t = "";
      try {
        const bytes: Uint8Array[] = [];
        for await (const b of files.read(`/runs/${run.id ?? id}/shared/${f}.json`)) bytes.push(b);
        t = Buffer.concat(bytes).toString("utf8");
      } catch {}
      r[f] = JSON.parse(t || "{}");
    }
    return r;
  };
  const call = {
    async run({ input }: Json) {
      busy++;
      try {
        return await act(input.op, input.input, await records());
      } catch (e) {
        failed.push(String(e));
        throw e;
      } finally {
        busy--;
      }
    },
  };
  const engine = createEngine({
    runStore: store,
    clock,
    loader: importLoader(async (h: string) => byHash.get(h) as Json),
    policy: singleUserPolicy(actor),
    // Children that wait must stay loaded, and there are more of them than the engine's 16 (../../interwoven/parallel/README.md).
    extensions: [history.extension],
    jobs: { call } as Json,
    hotSet: false,
    limits: { concurrency: 1000 },
  });
  const run: Json = id
    ? await history.resume(id)
    : await engine.start({
        process: (bundles.find((b: Json) => b.manifest.name === "Case") as Json).manifest.hash,
        actor,
      });
  const name: string = id ?? run.id;
  /** Until nothing moves. */
  async function rest() {
    for (let quiet = 0; quiet < 3 && !over; ) {
      await history.settled(name);
      await new Promise((r) => setTimeout(r, busy ? 20 : 0));
      quiet = busy ? 0 : quiet + 1;
    }
    if (failed.length) throw new Error(failed.splice(0).join("\n"));
    const bad = run.snapshot().filter((i: Json) => i.status === "failed");
    if (bad.length) {
      // The engine's own word for it: the facts of the last step.
      const why: string[] = [];
      for (const i of bad) {
        let last: Json;
        for await (const e of history.entries(name, i.instance) as AsyncIterable<Json>)
          if (e.facts || e.step?.facts) last = e;
        why.push(`${i.process}: ${JSON.stringify(last?.facts ?? last?.step?.facts ?? "")}`);
      }
      throw new Error(`a process failed: ${why.join("; ")}`);
    }
  }
  await rest();
  return {
    id: name,
    /** The program as built: a case can only go on with the one it began with. */
    bundles,
    records,
    async handle(event: Json) {
      clock.set(now());
      await run.sendEvent(
        { type: "event", payload: { id: crypto.randomUUID(), at: now(), ...event } },
        { actor },
      );
      await rest();
    },
    async tick() {
      clock.set(now());
      await rest();
    },
    /** When something is due next, if nobody writes. */
    wake: () =>
      // The ear of the case has a limit of ten years; that is nothing that is due.
      (clock.alarm ?? Number.POSITIVE_INFINITY) > now() + 5 * 365 * 864e5
        ? Number.POSITIVE_INFINITY
        : (clock.alarm as number),
    closed: () => run.snapshot().find((i: Json) => i.instance === "root")?.status === "completed",
    dump: () =>
      run
        .snapshot()
        .map(
          (i: Json) =>
            `${i.instance} ${i.process} ${i.status} ${i.machine.path.join("/")} ${JSON.stringify(i.variables)}`,
        ),
    stop: () => {
      over = true;
    },
  };
}
