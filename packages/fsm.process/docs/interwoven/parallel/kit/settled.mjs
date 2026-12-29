// Which wrong cases of the assembly are right under the other reading: the two settlings of ../../harness/score.mjs, which
// keeps them to itself. Copied by its text, so that it stays the same.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { score, wanted } from "../../harness/cases.mjs";

const text = readFileSync(join(import.meta.dirname, "../../harness/score.mjs"), "utf8");
const settled = new Function(`${text.slice(text.indexOf("function settled"), text.indexOf("/** The result as JSON"))}; return settled;`)();
export async function settle(p, c, r, rules, runtime) {
  r.settled = r.right || settled(c, r);
  if (r.settled || !rules) return;
  const want = p.lines(await wanted(p, c.scenario, { ...rules, onlyOnAgenda: true }));
  const other = await score(p, { ...c, want }, runtime);
  r.settled = other.right || settled(c, other);
  if (!r.settled) r.otherFaults = other.faults;
}
