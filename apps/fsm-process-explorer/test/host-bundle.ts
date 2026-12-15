// The apps' workerd host (workerd/host.ts, or a test's own host) as the one ES module the workerd
// and CellB runtimes run. A module of its own, without the runtimes' dependencies, so that the
// run's global setup bundles it too (cellb-prebuild.ts).
import { createHash } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { build as esbuild } from "esbuild";

const hostWorkers = new Map<string, Promise<string>>();
const HOST = fileURLToPath(new URL("../workerd/host.ts", import.meta.url));

/**
 * The apps' workerd host (or `entry`) as one ES module (the engine read from its sources): bundled
 * once per test process, or once for the run in `cache` (cellb-prebuild.ts).
 */
export function bundleHost(entry = HOST, cache?: string): Promise<string> {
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
