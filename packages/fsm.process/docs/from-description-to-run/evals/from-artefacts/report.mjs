// report.mjs: the report on one case that every side gives, whatever it is made with, and what its words mean.
const text = { type: "string" };
const obj = (properties, required = Object.keys(properties)) => ({
  type: "object",
  additionalProperties: false,
  required,
  properties,
});
export const ITEMS = {
  onboarding: {
    request: "the hiring manager's request is complete (name, role, start date, laptop choice)",
    it: "IT has the laptop ready and the accounts made",
    facilities: "Facilities has the desk and the badge ready",
    payroll: "Payroll has registered the contract",
    emailApproved: "the hiring manager approved the welcome email",
    emailSent: "the welcome email was sent to the new hire",
    buddyMet: "the buddy met the new hire on day one",
    survey: "the first-week survey is in",
    followUp: "the talk after a low rating was held",
  },
  purchase: {
    request: "the request is made",
    headApproval: "the head of department approved",
    financeApproval: "the Finance Director approved",
    order: "the order is with the right supplier",
    supplierConfirm: "the supplier confirmed the order",
    goodsComplete: "every ordered piece was received in good order, cancelled or credited",
    allPaid: "every piece received is invoiced and every invoice is paid",
  },
};
export const ACTIONS = {
  onboarding: {
    request: ["manager", "complete the request"],
    it: ["it", "get the laptop and the accounts ready"],
    laptopChoice: ["manager", "choose between the other laptop and waiting"],
    facilities: ["facilities", "get the desk and the badge ready"],
    payroll: ["payroll", "register the contract"],
    contractFile: ["peopleOps", "send the signed contract to Payroll"],
    escalate: ["peopleOps", "bring a team that is late to the Head of People"],
    headDecision: ["headOfPeople", "move the start date or cancel, after an escalation"],
    emailWrite: ["peopleOps", "write or change the welcome email"],
    emailReview: ["manager", "approve the welcome email or ask for changes"],
    emailSend: ["peopleOps", "send the welcome email"],
    buddyAssign: ["peopleOps", "find a buddy"],
    buddyMeet: ["buddy", "meet the new hire on day one"],
    survey: ["newHire", "answer the first-week survey"],
    followUp: ["peopleOps", "hold the talk after a low rating"],
  },
  purchase: {
    headApproval: ["head", "approve or refuse"],
    financeApproval: ["financeDirector", "approve or refuse"],
    order: ["buyer", "send the order"],
    supplierConfirm: ["supplier", "confirm the order (late: the buyer asks again)"],
    delivery: [
      "supplier",
      "deliver the missing or damaged pieces (late: the buyer asks for a new date)",
    ],
    restDecision: ["buyer", "wait on or cancel a rest that is more than 10 working days late"],
    invoice: ["supplier", "send the invoice"],
    payment: ["accountsPayable", "pay an invoice that may be paid"],
    refund: ["accountsPayable", "get back money paid too much"],
  },
};
export const VALUES = {
  onboarding: {
    startDate: "the start date as it stands now (YYYY-MM-DD), or empty",
    desk: "the desk number, or empty",
    assetTag: "the laptop's tag, or empty",
  },
  purchase: {
    received: "pieces received in good order so far (a number)",
    cancelled: "pieces cancelled or credited (a number)",
    invoiced: "the sum of all invoices so far (a number)",
    paid: "the sum of all money paid out so far (a number)",
  },
};
const enumOf = (o) => ({ type: "string", enum: Object.keys(o) });
export const schemaOf = (kind) =>
  obj({
    status: { type: "string", enum: ["running", "finished", "stopped"] },
    items: {
      type: "array",
      items: obj({
        item: enumOf(ITEMS[kind]),
        state: { type: "string", enum: ["done", "open", "notNeeded"] },
        basis: { type: "string", enum: ["evidence", "assumed"] },
        date: text,
        evidence: { type: "array", items: text },
      }),
    },
    values: obj(Object.fromEntries(Object.keys(VALUES[kind]).map((k) => [k, text]))),
    waitingFor: {
      type: "array",
      items: obj({ action: enumOf(ACTIONS[kind]), due: text, late: { type: "boolean" } }),
    },
    deviations: {
      type: "array",
      items: obj({ what: text, evidence: { type: "array", items: text } }),
    },
  });
const list = (o) =>
  Object.entries(o)
    .map(([k, v]) => `  - \`${k}\`: ${Array.isArray(v) ? `${v[0]}: ${v[1]}` : v}`)
    .join("\n");
/** What the fields mean: the same words for every side that is an AI reader */
export const explain = (
  kind,
) => `- \`status\`: \`running\`, \`finished\` (everything the process asks for is done) or \`stopped\` (refused, withdrawn, cancelled).
- \`items\`: every one of these, with its state now:
${list(ITEMS[kind])}
  \`done\` when it has happened, \`open\` when not, \`notNeeded\` when the process does not ask for it in this case. \`basis\`: \`evidence\` when an artefact says so; \`assumed\` when you conclude it although nothing says it. \`date\`: the day it happened (YYYY-MM-DD), or empty. \`evidence\`: the ids of the artefacts that show it.
- \`values\`:
${list(VALUES[kind])}
- \`waitingFor\`: what the case waits for now: each step that somebody can or must do next, not steps that must first wait for another. Who does it is given here:
${list(ACTIONS[kind])}
  \`due\`: the day by which the process wants it (YYYY-MM-DD), or empty. \`late\`: whether that day is past, so that a reminder goes out today.
- \`deviations\`: where this case left the written process, or where something went wrong that somebody must know: one short sentence each. Not mere lateness that nobody has to act on. An empty list is a good answer.`;
