// PROTOTYPE build: dist/process-debugger-ui.html, one self-contained page (double-click it).
import { mkdirSync, writeFileSync } from "node:fs";
import { bundlePage, root } from "./bundle.mjs";

mkdirSync(`${root}dist`, { recursive: true });
const html = await bundlePage();
writeFileSync(`${root}dist/process-debugger-ui.html`, html);
console.log(`wrote dist/process-debugger-ui.html (${Math.round(html.length / 1024)} KB)`);
