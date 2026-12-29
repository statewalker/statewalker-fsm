// The bundles of a library, or its problems.
import { readParallel } from "./library.mjs";

const at = process.env.ENGINE_NODE ?? "../../../../src/node/index.ts";
const { buildLibrary } = await import(process.env.ENGINE ?? "../../../../src/index.ts");
const { nodeBundler } = await import(at);
export async function build(folder) {
  const built = await buildLibrary(readParallel(folder), { bundler: nodeBundler() });
  return { ...built, text: built.issues.map((i) => `${i.severity} ${i.rule ?? i.code} ${i.process ?? ""} ${(i.path ?? []).join("/")}: ${i.message}`) };
}
if (process.argv[1] === import.meta.filename) {
  const b = await build(process.argv[2]);
  console.log(b.valid ? "valid" : "NOT VALID", b.text.length, "remarks");
  console.log(b.text.join("\n"));
}
