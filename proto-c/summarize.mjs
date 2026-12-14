// Summarize results/*.json(l) into tables (markdown) -> stdout
import fs from "node:fs";
const dir = new URL("./results/", import.meta.url).pathname;
const MB = (b) => (b / 1e6).toFixed(1);
const rows = [];
for (const f of fs.readdirSync(dir).sort()) {
  const p = dir + f;
  if (f.startsWith("git-") && f.endsWith(".jsonl")) {
    const lines = fs.readFileSync(p, "utf8").split("\n").filter((l) => l.startsWith("{"));
    const objs = lines.map((l) => JSON.parse(l));
    const w = objs.find((o) => o.kind);
    const loose = objs.find((o) => o.phase === "loose");
    const rp = objs.find((o) => o.phase === "repack-ad");
    const ag = objs.find((o) => o.phase === "gc-aggressive");
    const dl = objs.find((o) => o.packObjects);
    if (!w || !loose) continue;
    rows.push(
      `| git ${f.slice(4, -6)} | ${w.depth}/${w.siblings}/${w.chunk}/${w.every} | ${w.commits} | ${w.objects} | ${(w.objects / w.commits).toFixed(1)} | ${MB(w.rawBytes)} | ${MB(loose.apparentBytes)} | ${MB(loose.allocKiB * 1024)} | ${rp ? `${MB(rp.apparentBytes)} (${(rp.ms / 1000).toFixed(0)} s)` : "-"} | ${ag?.ms ? `${MB(ag.apparentBytes)} (${(ag.ms / 1000).toFixed(0)} s)` : ag?.skipped ? "skipped" : "-"} | ${dl ? `${dl.deltas}/${dl.packObjects}, chain ${dl.maxChain}` : "-"} | ${w.usPerCommit} |`,
    );
  }
}
console.log("| git reference | d/s/chunk/every | commits | objects | obj/commit | raw MB | loose MB (apparent) | loose MB (4K blocks) | repack -ad MB (time) | gc --aggressive MB (time) | deltas | µs/commit (Node writer) |");
console.log("|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const r of rows) console.log(r);

console.log("\n| webrun backend | config | d/s/chunk/every | commits | µs/commit wall | CPU µs/commit (first→last sample) | store size before | rows / files | read old snapshot (first/avg ms) | log 1000 (ids/with load ms) | gc time (cpu) | after gc size | after gc read avg ms | after gc deltas |");
console.log("|---|---|---|---|---|---|---|---|---|---|---|---|---|---|");
for (const f of fs.readdirSync(dir).sort()) {
  if (!(f.startsWith("wr") || f.startsWith("opfs-")) || !f.endsWith(".json")) continue;
  let o;
  try {
    o = JSON.parse(fs.readFileSync(dir + f, "utf8").split("\n").find((l) => l.startsWith("{")));
  } catch {
    console.log(`| ${f} | (no result: killed) |`);
    continue;
  }
  const s = o.sizes ?? {};
  const size = s.apparentBytes !== undefined ? `${MB(s.apparentBytes)} MB (${MB(s.allocKiB * 1024)} MB in 4K blocks)` : s.dbBytes !== undefined ? `${MB(s.dbBytes)} MB db` : s.storedBytes !== undefined ? `${MB(s.storedBytes)} MB (heap ${MB(s.heapUsed)})` : o.objects ? `${MB(o.objects.bytes)} MB (OPFS usage ${MB(o.estimate.usage)})` : "";
  const cnt = s.files ?? s.totalRows ?? s.objects ?? o.objects?.n;
  const samp = o.samples?.length ? `${o.samples[0].cpuUsPerCommit ?? Math.round(o.samples[0].msPerCommit * 1000)}→${o.samples.at(-1).cpuUsPerCommit ?? Math.round(o.samples.at(-1).msPerCommit * 1000)}` : "";
  const ag = o.afterGc;
  const agSize = ag ? (ag.sizes?.apparentBytes !== undefined ? `${MB(ag.sizes.apparentBytes)} MB` : ag.sizes?.dbBytes !== undefined ? `${MB(ag.sizes.dbBytes)} MB db (${MB(ag.sizes.dbstatBytes)} MB live)` : ag.objects ? `${MB(ag.objects.bytes)} MB` : "") : "-";
  const gcT = o.gc ? `${(o.gc.ms / 1000).toFixed(0)} s (${(o.gc.cpuMs / 1000).toFixed(0)} s)` : o.gcMs ? `${(o.gcMs / 1000).toFixed(0)} s` : "-";
  console.log(
    `| ${o.backend} | ${f.replace(/\.json$/, "")} | ${o.depth}/${o.siblings}/${o.chunk}/${o.every} | ${o.commits} | ${o.usPerCommit ?? Math.round(o.msPerCommit * 1000)} | ${o.cpuUsPerCommit ?? ""} (${samp}) | ${size} | ${cnt} | ${o.readOld.firstMs}/${o.readOld.avgMs} | ${o.log1000.idsMs ?? ""}/${o.log1000.withLoadMs ?? o.log1000.ms} | ${gcT} | ${agSize} | ${ag ? ag.readOld.avgMs : "-"} | ${ag?.verifyPack ?? ""} |`,
  );
}
