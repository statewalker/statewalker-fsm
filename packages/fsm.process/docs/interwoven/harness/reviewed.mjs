#!/usr/bin/env node
// reviewed.mjs <process>/<design>-<n> …: the review that design C gets (three fresh readers, then a mender), given to a
// finished design of another form: made/<process>/<design>-<n>-reviewed. Is it the form or the second look?
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { arr, ask, claude, obj, pool, text, WORK } from "./claude.mjs";
import { folder, THREADS, TOOLS } from "./make.mjs";
import { RUNTIMES } from "./runtimes.mjs";

const root = join(import.meta.dirname, "..");
const REVIEW = (thread, files) =>
  `You read a program you did not write. \`source.md\` is what its owner wants. The program is in the form described by \`KIT.md\`. Follow ${thread}. Look for what will go wrong: something the source asks that does not happen, something that happens and should not, or happens twice. Judge by the source alone; what it leaves open is no fault. List all faults at once, the gravest first, each with the words of the source, the course of events that shows it, and the place. No style, no praise. An empty list is a good answer.

${files}`;
const threads = {
  ...THREADS,
  storylines:
    "each **thing with a life of its own** in turn, from its beginning to each of its ends: in every condition it can be in, what every event does to it, and what the other things must learn of it",
};
const MEND = (file) =>
  `\`${file}\` is a program that runs the process described in \`source.md\`. Read \`KIT.md\` first, then \`source.md\`, \`events.json\`, \`operations.json\` and the program. Three readers who did not write it have read it against the source. \`review.json\` holds all they found, each following one kind of thread; some of it is said twice, and some may be wrong. Judge each by the source, try it with \`node try.mjs\` where you doubt it, and mend what is right, at its cause. End with one line for each finding: mended, or why not.`;

async function reviewed(name) {
  const [proc, id] = name.split("/");
  const form = id
    .split(/-(?=\d+$)/)[0]
    .replace("+", "")
    .replace("small-", "");
  const out = join(root, "made", proc, `${id}-reviewed`);
  if (existsSync(join(out, "made.json"))) return;
  const dir = join(WORK, "reviewed", proc, id);
  await folder(proc, form, dir);
  const { file } = RUNTIMES[form];
  copyFileSync(join(root, "made", proc, id, file), join(dir, file));
  const files = ["source.md", "KIT.md", "events.json", "operations.json", file]
    .map((f) => `--- ${f}\n${readFileSync(join(dir, f), "utf8")}`)
    .join("\n\n");
  const schema = obj({
    faults: arr(obj({ grave: { type: "boolean" }, source: text, course: text, place: text })),
  });
  const found = await Promise.all(
    Object.entries(threads).map(([k, t]) => ask(`review ${name} ${k}`, REVIEW(t, files), schema)),
  );
  const review = found.flatMap((f, i) =>
    f.value.faults.map((x) => ({ by: Object.keys(threads)[i], ...x })),
  );
  writeFileSync(join(dir, "review.json"), JSON.stringify(review, null, 1));
  const r = await claude(`mend ${name}`, MEND(file), { cwd: dir, args: TOOLS(form), budget: 2 });
  mkdirSync(out, { recursive: true });
  for (const x of [file, "review.json"]) copyFileSync(join(dir, x), join(out, x));
  const usd = r.usd + found.reduce((a, f) => a + f.usd, 0);
  writeFileSync(
    join(out, "made.json"),
    JSON.stringify(
      {
        usd: Math.round(usd * 100) / 100,
        sec: r.sec + Math.max(...found.map((f) => f.sec)),
        findings: review.length,
        says: r.text,
      },
      null,
      1,
    ),
  );
  console.log(`${name}-reviewed: made, $${usd.toFixed(2)}, ${review.length} findings`);
}
await pool(process.argv.slice(2), 2, reviewed);
