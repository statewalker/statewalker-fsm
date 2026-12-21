// The apps' workerd hosts (or a test's own host) as the one ES module the workerd and CellB
// runtimes run: the host of run objects (workerd/runs-host.ts) by default, the engine object's
// (workerd/host.ts) when named, as CellB runs it (statewalker/statewalker-fsm#392). A module of its
// own, without the runtimes' dependencies, so that the run's global setup bundles it too
// (cellb-prebuild.ts).
import { createHash } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";

const hostWorkers = new Map<string, Promise<string>>();
/** The apps' workerd host of one object per run: the run directory and the run objects. */
export const RUNS_HOST = fileURLToPath(new URL("../workerd/runs-host.ts", import.meta.url));
/** The apps' workerd host of one engine object (`EngineObject`): the second shape, CellB's. */
export const ENGINE_HOST = fileURLToPath(new URL("../workerd/host.ts", import.meta.url));
/** The apps' default workerd host: run objects. */
export const DEFAULT_HOST = RUNS_HOST;

/**
 * The apps' default workerd host (or `entry`) as one ES module (the engine read from its sources): bundled
 * once per test process, or once for the run in `cache` (cellb-prebuild.ts).
 */
export function bundleHost(entry = DEFAULT_HOST, cache?: string): Promise<string> {
  const known = hostWorkers.get(entry);
  if (known) return known;
  const file =
    cache &&
    join(cache, `host-${createHash("sha256").update(entry).digest("hex").slice(0, 16)}.js`);
  const bundle = () =>
    esbuild({
      entryPoints: [entry],
      bundle: true,
      write: false,
      format: "esm",
      platform: "neutral",
      target: "es2022",
      conditions: ["source", "worker", "browser"],
      mainFields: ["module", "main"],
      external: ["cloudflare:*"],
      // PROTOTYPE #415: the restart copy ("partial" or the bundle), for the whole bundle
      banner: { js: `globalThis.__proto415Mode = ${JSON.stringify(process.env.PROTO415_MODE ?? "bundle")};` },
      logLevel: "silent",
    }).then((result) => result.outputFiles[0].text);
  const bundled = !file
    ? bundle()
    : readFile(file, "utf8").catch(async () => {
        const text = await bundle();
        // Written beside it, then moved into place: a file there is a whole bundle.
        const partial = `${file}.${process.pid}.partial`;
        await writeFile(partial, text);
        await rename(partial, file);
        return text;
      });
  hostWorkers.set(entry, bundled);
  return bundled;
}
