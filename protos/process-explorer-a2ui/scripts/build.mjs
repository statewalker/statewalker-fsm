// PROTOTYPE build, both configurations:
//   dist/process-explorer.html   browser only: core and view in one self-contained page (double-click)
//   dist/server.mjs + client.html browser-server: `pnpm start` runs the core on Node, the page is the view
import { mkdirSync, writeFileSync } from "node:fs";
import { bundlePage, bundleServer, root } from "./bundle.mjs";

mkdirSync(`${root}dist`, { recursive: true });
const write = (name, html) => {
  writeFileSync(`${root}dist/${name}`, html);
  console.log(`wrote dist/${name} (${Math.round(html.length / 1024)} KB)`);
};
write("process-explorer.html", await bundlePage({ input: "src-processes/main-browser.tsx" }));
write("client.html", await bundlePage({ input: "src/app/main-client.tsx" }));
await bundleServer("src-processes/main-server.ts", `${root}dist/server.mjs`);
console.log("wrote dist/server.mjs");
