#!/usr/bin/env node
// score.mjs <reports.json> <cut>…: right and wrong statements of a side's reports against the hidden truth, by code.
// reports.json: { cut: { truthCaseId: report } }. The deviations are judged apart (judge.mjs).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ACTIONS } from "./report.mjs";
import { CUTS, cases, expected, known } from "./truth/expected.mjs";

const plan = JSON.parse(readFileSync(new URL("truth/plan.json", import.meta.url), "utf8"));
export const casesAt = (cut) =>
  cases.filter((c) => c.set === "running" && known(c, plan, CUTS[cut]));
const num = (s) => Number(String(s).replace(/[^\d.-]/g, "") || 0);

/** One case: lists of right, wrong (with why) and missing statements */
export function scoreCase(c, T, r) {
  const e = expected(c, T);
  const out = {
    right: 0,
    wrong: [],
    invented: [],
    actionRight: 0,
    actionWrong: [],
    actionMissing: [],
    actionDone: [],
    lateWrong: [],
    dueWrong: [],
    total: 0,
    actions: e.actions.length,
  };
  const count = (ok, what) => {
    out.total++;
    if (ok) out.right++;
    else out.wrong.push(what);
  };
  if (!r) {
    out.total =
      Object.values(e.items).filter((i) => i.state !== "any").length +
      1 +
      Object.keys(e.values).length;
    out.wrong.push("no report");
    out.actionMissing = e.actions.map((a) => a.action);
    return out;
  }
  count(r.status === e.status, `status ${r.status}, is ${e.status}`);
  const said = Object.fromEntries(r.items.map((i) => [i.item, i]));
  for (const [k, x] of Object.entries(e.items)) {
    if (x.state === "any") continue;
    const s = said[k];
    if (!s) count(false, `${k}: not said`);
    // it happened and nothing says so: open is right, and so is a conclusion marked as one
    else if (x.state === "unseen") {
      const ok = s.state === "open" || (s.state === "done" && s.basis === "assumed");
      count(ok, `${k}: ${s.state} by ${s.basis}, nothing says so`);
      if (!ok) out.invented.push(k);
    } else if (x.state === "done") count(s.state === "done", `${k}: ${s.state}, is done`);
    else {
      // in a case that is over, an open item and one no longer needed are the same
      const ok = e.status === "running" ? s.state === x.state : s.state !== "done";
      count(ok, `${k}: ${s.state} by ${s.basis}, is ${x.state}`);
      if (s.state === "done") out.invented.push(k);
    }
  }
  for (const [k, v] of Object.entries(e.values)) {
    const s = r.values[k] ?? "";
    count(
      typeof v === "number" ? Math.abs(num(s) - v) < 0.01 : String(s).trim() === v,
      `${k}: ${s || "empty"}, is ${v || "empty"}`,
    );
  }
  // the next steps: the pilot's half
  const doneAction = {
    request: "request",
    it: "it",
    facilities: "facilities",
    payroll: "payroll",
    emailReview: "emailApproved",
    emailSend: "emailSent",
    buddyMeet: "buddyMet",
    survey: "survey",
    followUp: "followUp",
    headApproval: "headApproval",
    financeApproval: "financeApproval",
    order: "order",
    supplierConfirm: "supplierConfirm",
    delivery: "goodsComplete",
    payment: "allPaid",
  };
  for (const w of r.waitingFor) {
    const x = e.actions.find((a) => a.action === w.action);
    if (x) {
      out.actionRight++;
      if (w.late !== x.late) out.lateWrong.push(`${w.action}: late ${w.late}, is ${x.late}`);
      if (x.due && w.due !== x.due)
        out.dueWrong.push(`${w.action}: due ${w.due || "empty"}, is ${x.due}`);
    } else if (!e.maybe.has(w.action)) {
      out.actionWrong.push(w.action);
      if (e.items[doneAction[w.action]]?.state === "done" || e.status !== "running")
        out.actionDone.push(w.action);
    }
  }
  out.actionMissing = e.actions
    .filter((a) => !r.waitingFor.some((w) => w.action === a.action))
    .map((a) => a.action);
  return out;
}

/** The share of statements two readings have in common: status, item states, values, next steps with their lateness */
export function agreement(a, b) {
  let same = 0;
  let all = 0;
  const add = (x, y) => {
    all++;
    if (x === y) same++;
  };
  add(a.status, b.status);
  const A = Object.fromEntries(a.items.map((i) => [i.item, i.state]));
  const B = Object.fromEntries(b.items.map((i) => [i.item, i.state]));
  for (const k of new Set([...Object.keys(A), ...Object.keys(B)])) add(A[k], B[k]);
  for (const k of Object.keys(a.values))
    add(String(a.values[k]).trim(), String(b.values[k] ?? "").trim());
  const wa = new Map(a.waitingFor.map((w) => [w.action, w.late]));
  const wb = new Map(b.waitingFor.map((w) => [w.action, w.late]));
  for (const k of new Set([...wa.keys(), ...wb.keys()])) add(wa.get(k), wb.get(k));
  return [same, all];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, ...cuts] = process.argv.slice(2);
  const reports = JSON.parse(readFileSync(file, "utf8"));
  const verbose = process.env.V;
  for (const cut of cuts.length ? cuts : Object.keys(CUTS)) {
    const sum = {
      cases: 0,
      right: 0,
      total: 0,
      invented: 0,
      actions: 0,
      actionRight: 0,
      actionWrong: 0,
      actionDone: 0,
      lateWrong: 0,
      dueWrong: 0,
    };
    for (const c of casesAt(cut)) {
      const s = scoreCase(c, CUTS[cut], reports[cut]?.[c.id]);
      sum.cases++;
      for (const k of Object.keys(sum))
        if (k !== "cases") sum[k] += Array.isArray(s[k]) ? s[k].length : s[k];
      if (
        verbose &&
        (s.wrong.length || s.actionWrong.length || s.actionMissing.length || s.lateWrong.length)
      )
        console.log(
          `  ${cut} ${c.id} ${c.name}: ${[...s.wrong, ...s.actionWrong.map((a) => `+${a} (${ACTIONS[c.kind][a][0]})`), ...s.actionMissing.map((a) => `-${a}`), ...s.lateWrong, ...s.dueWrong].join("; ")}`,
        );
    }
    console.log(`${cut} ${JSON.stringify(sum)}`);
  }
}
