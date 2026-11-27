// PROTOTYPE page bundler shared by `pnpm build` and `pnpm dev`: Rolldown bundles src/app/main.tsx,
// the Tailwind CLI compiles src/styles.css, and both are inlined into one self-contained HTML page.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { build } from "rolldown";

export const root = new URL("..", import.meta.url).pathname;

/** The page as one HTML string. `dev`: unminified, React's development build. */
export async function bundlePage({ dev = false } = {}) {
  const bundle = await build({
    input: `${root}src/app/main.tsx`,
    platform: "browser",
    resolve: { alias: { "@": `${root}src` } },
    transform: { define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"' } },
    output: { format: "iife", minify: !dev },
    write: false,
    // shadcn's radix parts start with "use client"; meaningless in a client-only bundle.
    onLog: (level, log, handler) => log.code !== "MODULE_LEVEL_DIRECTIVE" && handler(level, log),
  });
  const js = bundle.output[0].code.replaceAll("</script", "<\\/script");
  const css = execFileSync(`${root}node_modules/.bin/tailwindcss`, ["-i", `${root}src/styles.css`, ...(dev ? [] : ["--minify"])], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "ignore"],
  });
  return readFileSync(`${root}src/app/index.html`, "utf8")
    .replace("/*CSS*/", () => css)
    .replace("/*JS*/", () => js);
}
