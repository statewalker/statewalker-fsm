// Makes the version bump of the "version packages" pull request: reads .changes/*.md (first line
// minor or patch), bumps package.json, prepends CHANGELOG.md, removes the change files.
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from "node:fs";
const files = existsSync(".changes") ? readdirSync(".changes").filter((f) => f.endsWith(".md")) : [];
if (!files.length) { console.log("nothing to release"); process.exit(1); }
const changes = files.map((f) => readFileSync(`.changes/${f}`, "utf8").split("\n"));
const pkg = JSON.parse(readFileSync("package.json", "utf8"));
const [maj, min, pat] = pkg.version.split(".").map(Number);
pkg.version = changes.some((c) => c[0].trim() === "minor") ? `${maj}.${min + 1}.0` : `${maj}.${min}.${pat + 1}`;
writeFileSync("package.json", JSON.stringify(pkg, null, 2) + "\n");
const log = existsSync("CHANGELOG.md") ? readFileSync("CHANGELOG.md", "utf8") : "";
writeFileSync("CHANGELOG.md", `## ${pkg.version}\n\n${changes.map((c) => `- ${c.slice(1).join(" ").trim()}`).join("\n")}\n\n${log}`);
for (const f of files) rmSync(`.changes/${f}`);
console.log(`${pkg.name}@${pkg.version}`);
