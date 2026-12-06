// PROTOTYPE bundler shared by `pnpm build` and `pnpm dev`. Pages: Rolldown bundles an entry, the
// Tailwind CLI compiles src/styles.css, both are inlined into one self-contained HTML page.
// Server: Rolldown bundles a Node module (`ws` stays external: it loads optional native addons).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { build } from "rolldown";

export const root = new URL("..", import.meta.url).pathname;

/** shadcn's radix parts start with "use client"; meaningless in these bundles. */
const onLog = (level, log, handler) => log.code !== "MODULE_LEVEL_DIRECTIVE" && handler(level, log);

/**
 * One page as an HTML string.
 * @param input  the entry, relative to the project: src-processes/main-browser.tsx (core + view,
 *               MessageChannel) or src/app/main-client.tsx (view only, WebSocket)
 * @param dev    unminified, React's development build
 */
export async function bundlePage({ input, dev = false }) {
  const bundle = await build({
    input: `${root}${input}`,
    platform: "browser",
    resolve: { alias: { "@": `${root}src` } },
    transform: { define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"' } },
    output: { format: "iife", minify: !dev },
    write: false,
    onLog,
  });
  // Inline in <script>: "</script" would close it, and "<!--" … "<script" would put the parser in a
  // state where the real "</script>" no longer does. "\x3C" is "<" in strings, templates and regexes.
  const js = bundle.output[0].code.replace(/<(?=\/script|!--|script)/gi, "\\x3C");
  const css = execFileSync(
    `${root}node_modules/.bin/tailwindcss`,
    ["-i", `${root}src/styles.css`, ...(dev ? [] : ["--minify"])],
    {
      cwd: root,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    },
  );
  return readFileSync(`${root}src/app/index.html`, "utf8")
    .replace("/*CSS*/", () => css)
    .replace("/*JS*/", () => js);
}

/** A Node ES module from `input` (relative to the project), written to `file`. */
export async function bundleServer(input, file) {
  await build({
    input: `${root}${input}`,
    platform: "node",
    resolve: { alias: { "@": `${root}src` } },
    external: ["ws"],
    output: { format: "esm", file },
    onLog,
  });
}
