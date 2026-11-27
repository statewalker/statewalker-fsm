// PROTOTYPE build: writes dist/process-explorer.html — one self-contained file that opens by double-click.
import { mkdirSync, writeFileSync } from "node:fs";
import { bundlePage, root } from "./bundle.mjs";

const html = await bundlePage();
mkdirSync(`${root}dist`, { recursive: true });
writeFileSync(`${root}dist/process-explorer.html`, html);
console.log(`wrote dist/process-explorer.html (${Math.round(html.length / 1024)} KB)`);
