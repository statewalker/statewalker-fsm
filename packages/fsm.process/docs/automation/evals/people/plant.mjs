// Puts the same fault into the three forms of a process, for people to find.
//   node plant.mjs <coarse|detailed|script> <workflow> <folder with a copy of the form>
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const [form, workflow, dir] = process.argv.slice(2);
const swap = (file, from, to) => {
  const text = readFileSync(join(dir, file), "utf8");
  if (text.split(from).length !== 2) throw new Error(`${file}: not exactly once: ${from}`);
  writeFileSync(
    join(dir, file),
    text.replace(from, () => to),
  );
};
const change = (file, how) => {
  const json = JSON.parse(readFileSync(join(dir, file), "utf8"));
  how(json);
  writeFileSync(join(dir, file), JSON.stringify(json, null, 2));
};
const find = (state, key) =>
  state.key === key ? state : (state.states ?? []).map((s) => find(s, key)).find(Boolean);

const plant = {
  // the reason of the second approver gets lost
  refunds: {
    coarse: () =>
      change("frame.json", (f) => {
        delete f.states.AskJonas.keep;
      }),
    script: () =>
      swap(
        "automation.mjs",
        `        return (await step.waitForEvent("Jonas's answer", { type: jonas, timeout: "365 days" }))
          .payload;`,
        `        const { payload } = await step.waitForEvent("Jonas's answer", {
          type: jonas,
          timeout: "365 days",
        });
        return { yes: payload.yes };`,
      ),
    detailed: () =>
      change("processes/Refund/process.fsm.json", (chart) => {
        const no = find(chart, "AskJonas").events.find((e) => e.event === "jonasRefused");
        no.when =
          'forms.askJonas.status == "answered" && forms.askJonas.value.decision == "reject"';
        delete no.message;
        no.set.why = '"No reason was given."';
      }),
  },
  // the limit is ten times too high
  invoices: {
    coarse: () => swap("steps.mjs", "> 100000 ?", "> 1000000 ?"),
    script: () => swap("automation.mjs", "1000_00;", "10000_00;"),
    detailed: () => swap("processes/Invoice/process.json", '"default": 1000', '"default": 10000'),
  },
  // a lost answer of the pager counts as a ring
  tickets: {
    coarse: () =>
      swap("steps.mjs", '        return "unsure";\n      }', '        return "rang";\n      }'),
    script: () =>
      swap(
        "automation.mjs",
        'return { unsure: "the pager gave no answer" };',
        "return { rang: true };",
      ),
    detailed: () =>
      change("processes/SortTicket/process.fsm.json", (chart) => {
        find(chart, "Alarm").transitions.find((t) => t[1] === "ringUnsure")[2] = "";
        const at = chart.transitions.findIndex((t) => t[0] === "Alarm");
        chart.transitions.splice(at + 1, 0, ["Alarm", "ringUnsure", "Sorting"]);
      }),
  },
};
plant[workflow][form]();
