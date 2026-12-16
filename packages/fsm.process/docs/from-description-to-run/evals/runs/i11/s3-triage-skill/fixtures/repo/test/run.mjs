// Runs every test file in test/ (each throws on failure).
import fs from "node:fs";
for (const f of fs.readdirSync(new URL(".", import.meta.url)).filter((f) => f.endsWith(".test.mjs"))) {
  await import(new URL(f, import.meta.url)); console.log("ok", f);
}
