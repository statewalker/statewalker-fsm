#!/usr/bin/env node
// plant-facts.mjs: the planted faults of design C once more, with one small addition to the form: what an event says is a
// value (`facts` of the scene, `given` of the outcome) and not only a word in the text of `if`. The values are taken from
// those texts by rule, the same for all versions. What does the check find now, before anything runs?
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { check } from "./check.mjs";

const root = join(import.meta.dirname, "..");
const FACTS = {
  PaymentNotice: ["authorised", "confirmed", "rejected"],
  CourierNotice: ["collected", "delivered", "undeliverable"],
};
const events = Object.keys(
  JSON.parse(readFileSync(join(root, "processes/checkout/events.json"), "utf8")),
);
/** The declaration with the values of FACTS put in by rule. */
export const withFacts = (p) => {
  for (const [id, values] of Object.entries(FACTS)) {
    p.scenes[id].facts = { says: values };
    for (const o of p.scenes[id].outcomes) {
      const words = /^says ([a-z]+(?: or [a-z]+)*)/
        .exec(o.if ?? "")?.[1]
        .split(" or ")
        .filter((w) => values.includes(w));
      if (words?.length) o.given = { says: words };
    }
  }
  return p;
};
if (process.argv[1] === import.meta.filename) {
  const said = (text) => {
    const r = check(withFacts(JSON.parse(text)), events);
    return [...r.problems, ...r.notes];
  };
  const original = readFileSync(join(root, "made/checkout/stage-1/play.json"), "utf8");
  const before = said(original);
  console.log("the original:", before);
  const rows = JSON.parse(readFileSync(join(root, "made/planted/stage-1.json"), "utf8")).map(
    ({ n, edits }) => {
      let s = original;
      for (const e of edits) if (e.file === "play.json") s = s.replace(e.find, () => e.replace);
      const found = said(s).filter((x) => !before.includes(x));
      return { n, found: found.length, first: found.slice(0, 2) };
    },
  );
  console.log(rows);
  writeFileSync(
    join(root, "results/planted-stage-1-with-facts.json"),
    JSON.stringify({ original: before, rows }, null, 1),
  );
}
