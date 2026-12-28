// view.mjs: a followed run → the report every side gives (../from-artefacts/report.mjs). The projection of each process
// is written by hand: which of its steps stands for which item and which next action.
/** The last time a step was answered. A fact the process had no place for still happened: it counts, and is a deviation too. */
const last = (r, step, ...events) => {
  const is = (s, e) => s === step && (!events.length || events.includes(e));
  const m = r.moves.findLast((x) => is(x.step, x.event));
  if (m) return m;
  const f = r.unfit.findLast((x) => is(x.step, x.answer));
  return f && { step, event: f.answer, kind: "fact", fact: f };
};
const dayOf = (v) => (Number(v) > 0 ? new Date(Number(v)).toISOString().slice(0, 10) : "");
const item = (name, m, other = "open") =>
  m
    ? { item: name, state: "done", basis: m.kind === "fact" ? "evidence" : "assumed", date: m.fact?.happened ?? "", evidence: m.fact ? [m.fact.artefact] : [] }
    : { item: name, state: other, basis: "evidence", date: "", evidence: [] };

export const VIEWS = {
  onboarding: {
    /** Steps nobody would report: the driver passes them by itself, and the view does not speak of them */
    silent: ["TellManager", "TellTeams", "ReturnRequest"],
    actions: { FillRequest: "request", CompleteRequest: "request", OrderLaptop: "it", WaitForStock: "it", PickLaptop: "laptopChoice", PrepareDesk: "facilities", RegisterContract: "payroll", AttachContract: "contractFile", Escalate: "escalate", WriteEmail: "emailWrite", ReviewEmail: "emailReview", WaitEmailDay: "emailSend", SendEmail: "emailSend", AssignBuddy: "buddyAssign", WaitDayOne: "buddyMeet", MeetBuddy: "buddyMeet", WaitWeekEnd: "survey", AnswerSurvey: "survey", FollowUp: "followUp" },
    due: (v) => ({ emailWrite: dayOf(v.emailAt), emailReview: dayOf(v.emailAt), emailSend: dayOf(v.emailAt), buddyAssign: dayOf(v.dayOneAt), buddyMeet: dayOf(v.dayOneAt), survey: dayOf(v.weekEndAt) }),
    report(r) {
      const early = r.open.some((o) => ["FillRequest", "ReturnRequest", "CompleteRequest"].includes(o.step));
      const rating = Number(last(r, "AnswerSurvey", "surveyed")?.fact?.values.rating);
      const sent = last(r, "SendEmail", "sent");
      const value = (step, k) => last(r, step, "teamConfirmed")?.fact?.values[k] ?? "";
      return {
        status: r.ended === "complete" ? "finished" : r.ended ? "stopped" : "running",
        items: [
          item("request", early ? undefined : (last(r, "CompleteRequest", "submitted") ?? last(r, "FillRequest", "submitted"))),
          item("it", last(r, "OrderLaptop", "teamConfirmed")),
          item("facilities", last(r, "PrepareDesk", "teamConfirmed")),
          item("payroll", last(r, "RegisterContract", "teamConfirmed")),
          item("emailApproved", last(r, "ReviewEmail", "emailApproved"), sent ? "notNeeded" : "open"),
          item("emailSent", sent),
          item("buddyMet", last(r, "MeetBuddy", "met")),
          item("survey", last(r, "AnswerSurvey", "surveyed")),
          item("followUp", last(r, "FollowUp", "held"), rating > 2 ? "notNeeded" : "open"),
        ],
        values: { startDate: r.unfit.findLast((f) => f.step === "Escalate" && f.answer === "moved")?.values.newDate ?? r.vars.startDate ?? "", desk: value("PrepareDesk", "deskNumber"), assetTag: value("OrderLaptop", "assetTag") },
      };
    },
  },
};

const short = (s) => s.replace(/\.$/, "");
export function report(kind, model, r, all, today) {
  const V = VIEWS[kind];
  const base = V.report(r, all);
  const steps = new Map(model.processes.flatMap((p) => p.steps.map((s) => [s.id, s])));
  const dues = V.due(r.vars, r);
  const waitingFor = [];
  if (base.status === "running")
    for (const o of [...r.open, ...r.then]) {
      const action = V.actions[o.step];
      if (!action || waitingFor.some((w) => w.action === action)) continue;
      const due = dues[action] || o.due || (r.then.includes(o) ? (r.open.find((x) => x.due)?.due ?? "") : "");
      waitingFor.push({ action, due, late: due !== "" && due < today });
    }
  const deviations = [];
  const say = (what, ...evidence) => deviations.push({ what, evidence: evidence.filter(Boolean) });
  for (const [i, m] of r.moves.entries()) {
    const s = steps.get(m.step);
    if (!s || V.silent.includes(m.step)) continue;
    const after = r.moves.slice(i + 1).find((x) => x.fact);
    if (m.kind === "assumed")
      say(`Nothing shows that this was done: ${short(s.description)}. It is only assumed, because later steps happened${after ? ` (${short(after.fact.what)})` : ""}.`, after?.fact.artefact);
    else if (m.outOfOrder) say(`Out of order: "${short(m.fact.what)}" (${m.fact.happened}) came only after steps that should have waited for it.`, m.fact.artefact);
    if (m.late && m.fact) say(`"${short(m.fact.what)}" came on ${m.fact.happened}, after its day (${m.late}), and what the process wants then was not seen: ${short(s.deadline?.description ?? "")}.`, m.fact.artefact);
    if (m.late && m.kind === "time" && after && after === r.moves[i + 1]) say(`"${short(after.fact.what)}" came on ${after.fact.happened}, later than its day (${m.late}).`, after.fact.artefact);
  }
  for (const o of r.open) if (o.due && o.due < today && r.then.length && steps.get(o.step)?.deadline) say(`Late since ${o.due} and not answered: ${short(steps.get(o.step).description)}; the process now wants: ${r.then.map((t) => short(steps.get(t.step).description)).join(", ")}.`);
  for (const f of r.unfit) say(`Does not fit the process at this point: ${f.what}`, f.artefact);
  for (const f of all) if (f.standing.startsWith("contradicts")) say(`Contradicted: ${f.what}`, f.artefact);
  return { ...base, waitingFor, deviations };
}
