// Builds the test page (index.html, main.js, styles.css) into `outdir`: the page bundled by esbuild,
// the workspace's packages read from their sources; the styles by the Tailwind v4 CLI.
import { execFile } from "node:child_process";
import { copyFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { build } from "esbuild";

const here = dirname(fileURLToPath(import.meta.url));
const pkg = join(here, "..", "..", "..");

export async function buildPage(outdir: string): Promise<string> {
  await build({
    entryPoints: { main: join(here, "main.tsx") },
    bundle: true,
    format: "esm",
    platform: "browser",
    target: "es2022",
    outdir,
    conditions: ["source"],
    jsx: "automatic",
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    logLevel: "error",
  });
  await copyFile(join(here, "index.html"), join(outdir, "index.html"));
  const cli = join(pkg, "node_modules", ".bin", "tailwindcss");
  await promisify(execFile)(
    cli,
    ["-i", join(here, "styles.css"), "-o", join(outdir, "styles.css")],
    {
      cwd: pkg,
    },
  );
  return outdir;
}
