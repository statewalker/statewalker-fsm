// oracle.mjs: a case's facts as a perfect reader would give them, from the hidden truth: what was reported by the moment.
const MAP = {
  onboarding: {
    request: ["FillRequest", "submitted"],
    returned: ["ReturnRequest", "returned"],
    it: ["OrderLaptop", "teamConfirmed"],
    stockOut: ["OrderLaptop", "outOfStock"],
    facilities: ["PrepareDesk", "teamConfirmed"],
    payroll: ["RegisterContract", "teamConfirmed"],
    contractMissing: ["RegisterContract", "contractMissing"],
    contractFile: ["AttachContract", "attached"],
    moved: ["Escalate", "moved"],
    emailWritten: ["WriteEmail", "written"],
    emailApproved: ["ReviewEmail", "emailApproved"],
    changesAsked: ["ReviewEmail", "changesAsked"],
    emailSent: ["SendEmail", "sent"],
    buddyAssign: ["AssignBuddy", "assigned"],
    buddyMet: ["MeetBuddy", "met"],
    survey: ["AnswerSurvey", "surveyed"],
    followUp: ["FollowUp", "held"],
    cancelled: ["WITHDRAW", "cancelAsked"],
  },
  purchase: {
    request: ["AskGoods", "requested"],
    headApproval: ["HeadDecide", "headApproved"],
    financeApproval: ["FinanceDecide", "financeApproved"],
    rejected: ["HeadDecide", "headRefused"],
    order: ["SendOrder", "orderSent"],
    supplierConfirm: ["SupplierConfirms", "dateConfirmed"],
    rest: ["SupplierConfirms", "dateConfirmed"],
    delivery: ["GoodsIn", "goodsCounted"],
    invoice: ["Invoice", "invoiceReceived"],
    hold: ["MatchInvoice", "leftOnHold"],
    cancelRest: ["LateRest", "restGivenUp"],
    payment: ["Pay", "invoicePaid"],
  },
};
export function oracle(c, T) {
  const out = [];
  const add = (e, step, answer, values = {}, reported = e.reports.find((r) => r.at <= T)) => {
    if (!reported) return;
    const clean = Object.fromEntries(
      Object.entries(values)
        .filter(([, v]) => v !== null && v !== undefined)
        .map(([k, v]) => [k, String(v)]),
    );
    out.push({
      id: out.length,
      artefact: reported.key,
      happened: e.at.slice(0, 10),
      reported: reported.at,
      what: `${c.name}: ${e.item}`,
      quote: "",
      standing: "new",
      step,
      answer,
      values: clean,
    });
  };
  const start =
    { "h-o5": "2027-03-08", o05: "2027-05-10" }[c.id] ?? (c.start ? `2027-${c.start}` : "");
  for (const e of c.events) {
    if (e.at > T) continue;
    const m =
      e.item === "laptopChoice"
        ? ["PickLaptop", e.choice === "wait" ? "waitPicked" : "otherPicked"]
        : MAP[c.kind]?.[e.item];
    if (!m) continue;
    if (c.kind === "purchase") {
      add(
        e,
        ...m,
        e.item === "request"
          ? {
              item: c.item,
              quantity: c.qty,
              unitPrice: c.price,
              supplier: c.supplier,
              costCentre: "known",
            }
          : {
              orderNumber: c.po,
              supplier: e.item === "order" ? c.supplier : null,
              promised: e.promised && `2027-${e.promised}`,
              pieces: e.good ?? e.qty,
              damaged: e.damaged,
              number: e.no,
              date: e.item === "invoice" ? e.at.slice(0, 10) : null,
              amount: e.amount,
            },
      );
      continue;
    }
    if (e.item === "request") {
      const whole = {
        newHire: c.hire,
        jobRole: c.role,
        team: c.manager,
        laptop: c.laptop,
        buddy: c.buddy,
        startDate: start,
      };
      if (["h-o2", "o02"].includes(c.id)) {
        const first = { ...e, at: c.id === "o02" ? "2027-04-13T10:00" : "2027-01-11T10:00" };
        const miss = c.id === "o02" ? "laptop" : "startDate";
        add(first, "FillRequest", "submitted", { ...whole, [miss]: undefined });
        add(e, "ReturnRequest", "returned", { note: "missing" });
        add(e, "CompleteRequest", "submitted", { [miss]: whole[miss] });
      } else add(e, ...m, whole);
      if (!c.events.some((x) => x.item === "contractMissing"))
        add({ ...e, item: "contract sent" }, "AttachContract", "attached", {
          contractFile: "attached",
        });
    } else if (e.item === "returned") {
      add(e, "FillRequest", "submitted", {
        newHire: c.hire,
        jobRole: c.role,
        laptop: c.laptop,
        buddy: c.buddy,
      });
      add(e, ...m, { note: "missing" });
    } else
      add(e, ...m, {
        assetTag: e.tag,
        deskNumber: e.desk,
        newDate: e.to && `2027-${e.to}`,
        verdict: e.to && "move",
        rating: e.rating,
        comment: e.item,
        buddy: "somebody",
        contractFile: "attached",
        startTime: "9:00",
        reception: "the buddy",
        schedule: "plan",
      });
  }
  return out;
}
