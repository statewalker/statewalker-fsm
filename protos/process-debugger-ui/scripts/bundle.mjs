// PROTOTYPE bundler shared by `pnpm build` and `pnpm dev`: Rolldown bundles src/app/main.tsx, the
// Tailwind CLI compiles src/styles.css, both are inlined into one self-contained HTML page.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { build } from "rolldown";

export const root = new URL("..", import.meta.url).pathname;
/** The sibling prototype whose process packages and engine F executes. */
const a2ui = new URL("../../process-explorer-a2ui/", import.meta.url).pathname;

/** `@/…` means the importing project's src/: this one's, or process-explorer-a2ui's for its files. */
const atAlias = {
  name: "at-alias",
  resolveId(source, importer) {
    if (!source.startsWith("@/")) return null;
    const base = importer?.startsWith(a2ui) ? `${a2ui}src/` : `${root}src/`;
    return this.resolve(base + source.slice(2), importer, { skipSelf: true });
  },
};

/** One React: the sibling's files (its renderer, its packages' dependencies) use this project's copy. */
const oneReact = {
  name: "one-react",
  resolveId(source, importer) {
    if (
      !/^(react|react-dom|scheduler)(\/|$)/.test(source) ||
      !importer ||
      importer.startsWith(`${root}src/`)
    )
      return null;
    return this.resolve(source, `${root}src/app/main.tsx`, { skipSelf: true });
  },
};

/** shadcn's radix parts start with "use client"; meaningless in this bundle. */
const onLog = (level, log, handler) => log.code !== "MODULE_LEVEL_DIRECTIVE" && handler(level, log);

/** The page as an HTML string; `dev` keeps it unminified, on React's development build. */
export async function bundlePage({ dev = false } = {}) {
  const bundle = await build({
    input: `${root}src/app/main.tsx`,
    platform: "browser",
    plugins: [atAlias, oneReact],
    transform: { define: { "process.env.NODE_ENV": dev ? '"development"' : '"production"' } },
    output: { format: "iife", minify: !dev },
    write: false,
    onLog,
  });
  // "</script" or "<!--" inside the inlined code would break the <script> element.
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
