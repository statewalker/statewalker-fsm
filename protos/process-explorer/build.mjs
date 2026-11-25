// PROTOTYPE build: bundles src/product-report/main.js (the generic explorer + the product-report package) (with @statewalker/fsm and fsm-charts) and inlines it and
// the CSS into one self-contained process-explorer.html that opens by double-click.
import { readFileSync, writeFileSync } from "node:fs";
import * as esbuild from "esbuild";

const out = new URL("./process-explorer.html", import.meta.url);

async function build() {
  const result = await esbuild.build({
    entryPoints: [new URL("./src/product-report/main.js", import.meta.url).pathname],
    bundle: true,
    format: "iife",
    minify: true,
    write: false,
    target: "es2022",
    jsx: "automatic",
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const js = result.outputFiles[0].text.replaceAll("</script", "<\\/script");
  const css = readFileSync(new URL("./src/explorer/styles.css", import.meta.url), "utf8");
  const html = readFileSync(new URL("./src/explorer/index.html", import.meta.url), "utf8")
    .replace("/*CSS*/", () => css)
    .replace("/*JS*/", () => js);
  writeFileSync(out, html);
  console.log(`wrote ${out.pathname} (${Math.round(html.length / 1024)} KB)`);
}

await build();
