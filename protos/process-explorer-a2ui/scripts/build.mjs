// PROTOTYPE build: Rolldown bundles src/app/main.tsx, the Tailwind CLI compiles src/styles.css, and
// both are inlined into dist/process-explorer.html — one self-contained file that opens by double-click.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { build } from "rolldown";

const root = new URL("..", import.meta.url).pathname;

const bundle = await build({
  input: `${root}src/app/main.tsx`,
  platform: "browser",
  resolve: { alias: { "@": `${root}src` } },
  transform: { define: { "process.env.NODE_ENV": '"production"' } },
  output: { format: "iife", minify: true },
  write: false,
  // shadcn's radix parts start with "use client"; meaningless in a client-only bundle.
  onLog: (level, log, handler) => log.code !== "MODULE_LEVEL_DIRECTIVE" && handler(level, log),
});
const js = bundle.output[0].code.replaceAll("</script", "<\\/script");
const css = execFileSync(`${root}node_modules/.bin/tailwindcss`, ["-i", `${root}src/styles.css`, "--minify"], {
  cwd: root,
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
});
const html = readFileSync(`${root}src/app/index.html`, "utf8")
  .replace("/*CSS*/", () => css)
  .replace("/*JS*/", () => js);
mkdirSync(`${root}dist`, { recursive: true });
writeFileSync(`${root}dist/process-explorer.html`, html);
console.log(`wrote dist/process-explorer.html (${Math.round(html.length / 1024)} KB)`);
