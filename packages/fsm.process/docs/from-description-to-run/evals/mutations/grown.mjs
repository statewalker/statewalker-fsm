#!/usr/bin/env node
// grown.mjs <n>: keeps model.json as version n when it passes the model's check and loses nothing version n-1 held:
// a step stays, or opens into a phase of its name; every end and role stays.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const list = (x) => x ?? [];
export function lost(before, now) {
  const out = [];
  const roles = new Set(now.roles.map((r) => r.id));
  for (const r of before.roles) if (!roles.has(r.id)) out.push(`the role ${r.id} is gone`);
  for (const p of before.processes) {
    const q = now.processes.find((x) => x.name === p.name);
    if (!q) {
      out.push(`the process ${p.name} is gone`);
      continue;
    }
    // a step may also have moved into a process of its own
    const ids = new Set(
      now.processes.flatMap((x) => [
        x.name,
        ...x.steps.map((s) => s.id),
        ...list(x.phases).map((f) => f.id),
      ]),
    );
    for (const s of [...p.steps, ...list(p.phases)])
      if (!ids.has(s.id))
        out.push(
          `${p.name}/${s.id} is gone: a step stays, or opens into a phase (or a process) of its name`,
        );
    for (const e of p.ends)
      if (!q.ends.some((x) => x.event === e.event))
        out.push(`${p.name}: the end ${e.event} is gone`);
  }
  return out;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const n = Number(process.argv[2]);
  const r = spawnSync("node", ["kit/check.mjs"], { encoding: "utf8" });
  process.stdout.write(r.stdout + r.stderr);
  const json = (p) => JSON.parse(readFileSync(p, "utf8"));
  const gone =
    existsSync(`versions/${n - 1}.json`) && existsSync("model.json")
      ? lost(json(`versions/${n - 1}.json`), json("model.json"))
      : [];
  if (!existsSync(`versions/${n}.md`))
    gone.push(`versions/${n}.md is missing: the description this version models`);
  if (gone.length) console.log(gone.join("\n"));
  if (!r.status && !gone.length) copyFileSync("model.json", `versions/${n}.json`);
  console.log(!r.status && !gone.length ? `version ${n}: kept` : `version ${n}: not yet`);
  process.exit(!r.status && !gone.length ? 0 : 1);
}
