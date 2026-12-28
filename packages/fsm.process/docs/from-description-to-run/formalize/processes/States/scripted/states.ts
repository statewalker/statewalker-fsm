// States' stand-in: the request's lifecycle (pending, signed by the lead, approved, booked; expired when nobody reviews it) driven by the approval workflow.
// The head's decline is open until the owner answers it (a question round); HR adds a second round. Marker lines of
// the source: a loop the lead may repeat without limit (no bound), the head's step folded into the lead's (an omission).
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: {
    read(p: string): AsyncIterable<Uint8Array>;
    write(p: string, c: Iterable<Uint8Array>): Promise<void>;
  };
};
const dec = new TextDecoder();
async function read(call: Call, p: string): Promise<string | undefined> {
  let out = "";
  let any = false;
  for await (const chunk of call.files.read(p)) {
    out += dec.decode(chunk, { stream: true });
    any = true;
  }
  return any ? out : undefined;
}
async function readJson(call: Call, p: string): Promise<any> {
  try {
    return JSON.parse((await read(call, p)) ?? "");
  } catch {
    return undefined;
  }
}
const put = (call: Call, p: string, v: unknown) =>
  call.files.write(p, [
    new TextEncoder().encode(typeof v === "string" ? v : `${JSON.stringify(v, null, 2)}\n`),
  ]);
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
// What the stand-in reads: the source's own lines (markers of the sample's variants) and the owner's answers by id.
async function context(call: Call) {
  const source = (await read(call, "/source.md")) ?? "";
  const answers = list(await readJson(call, "/model/answers.json"));
  return {
    has: (line: string) => source.split("\n").includes(line),
    answered: (id: string) => answers.some((a) => a?.id === id),
  };
}

export async function ListStates(call: Call) {
  const { has, answered } = await context(call);
  if (has("Leave rules are listed elsewhere."))
    throw new Error("the leave rules are not in the source and cannot be read"); // the real agent could not either
  const hr = has("Requests over ten days also need HR.");
  const states: any[] = [
    {
      id: "Draft",
      process: "approval",
      from: ["I2", "I4", "I7"],
      kind: "agent",
      role: "assistant",
      description: "Draft the coverage note.",
      holds: { label: "pending", facts: ["no coverage note exists"] },
      outcome: "note.md names a taker for each open task.",
      next: [{ when: "the note passed its check", to: "Review" }],
    },
    {
      id: "Review",
      process: "approval",
      from: ["I9", "I11", "I25"],
      kind: "person",
      role: "team lead",
      description: "Approve the request, send the note back or decline.",
      holds: { label: "pending", facts: ["note.md names a taker for each open task"] },
      outcome: "leadVerdict is approve, sendBack or decline.",
      next: [
        { when: "approved", to: "HeadApproval" },
        { when: "sent back", to: "Draft" },
        { when: "declined", to: "closed" },
        { when: "two days pass with no review", to: "expired" },
      ],
    },
    {
      id: "HeadApproval",
      process: "approval",
      from: ["I15"],
      kind: "person",
      role: "department head",
      description: "Give the final approval.",
      holds: { label: "signed by the lead", facts: ["the request carries the lead's signature"] },
      outcome: "headVerdict is approve or decline.",
      next: [
        { when: "approved", to: hr ? "HrApproval" : "Book" },
        ...(answered("gap:no-decline:HeadApproval") ? [{ when: "declined", to: "closed" }] : []),
      ],
    },
    {
      id: "Book",
      process: "request lifecycle",
      from: ["I17", "I18"],
      kind: "agent",
      role: "assistant",
      description: "Add the leave to the calendar and tell the employee.",
      holds: { label: "approved", facts: ["the request carries both signatures"] },
      outcome: "calendar-entry.md lists the dates.",
      next: [{ when: "the entry passed its check", to: "booked" }],
    },
  ];
  if (hr && answered("cast:hr-acts"))
    states.splice(3, 0, {
      id: "HrApproval",
      process: "approval",
      from: ["I22"],
      kind: "person",
      role: "HR",
      description: "Approve a long request.",
      holds: { label: "signed by the head", facts: ["the request carries the head's signature"] },
      outcome: "hrVerdict is approve or decline.",
      next: [
        { when: "approved", to: "Book" },
        ...(answered("gap:no-decline:HrApproval") ? [{ when: "declined", to: "closed" }] : []),
      ],
    });
  else if (hr) states[2].next[0].to = "Book";
  // The employee confirms the booked dates last: a decline there ends "closed", as the lead's refusal does (Gaps asks).
  if (has("The employee confirms the booked dates.")) {
    states.find((s) => s.id === "Book").next[0].to = "Confirm";
    states.push({
      id: "Confirm",
      process: "approval",
      from: ["I17"],
      kind: "person",
      role: "employee",
      description: "Confirm the booked dates.",
      holds: { label: "booked", facts: ["calendar-entry.md lists the dates"] },
      outcome: "the employee confirmed the dates.",
      next: [
        { when: "confirmed", to: "booked" },
        { when: "declined", to: "closed" },
      ],
    });
  }
  // v1.3: the draft goes through nine checks of its own before the review (a long chain: thirteen leaves in one phase).
  if (has("The note goes through nine checks before the review.")) {
    const checks = [
      "Dates",
      "Balance",
      "Overlap",
      "Holidays",
      "Team",
      "Tasks",
      "Takers",
      "Handover",
      "Policy",
    ].map((n) => `Check${n}`);
    const at = states.findIndex((s) => s.id === "Review");
    states.splice(
      at,
      0,
      ...checks.map((id, i) => ({
        id,
        process: "approval",
        from: ["I4"],
        kind: "agent",
        role: "assistant",
        description: `Check the note's ${id.slice(5).toLowerCase()}.`,
        holds: {
          label: "pending",
          facts: [
            "note.md names a taker for each open task",
            ...checks
              .slice(0, i)
              .map((c) => `note.md passed the ${c.slice(5).toLowerCase()} check`),
          ],
        },
        outcome: `note.md passed the ${id.slice(5).toLowerCase()} check.`,
        next: [{ when: "the check passed", to: checks[i + 1] ?? "Review" }],
      })),
    );
    states[0].next[0].to = checks[0];
  }
  const ends = [
    {
      name: "booked",
      from: ["I19"],
      requires: "the request carries both signatures and shows on the calendar",
    },
    { name: "closed", from: ["I12"], requires: "the employee was told why" },
    { name: "expired", from: ["I26"], requires: "the review window passed with no review" },
  ];
  // A source letting the lead send back as often as needed: a loop through a person, with no bound.
  const loops = [
    {
      from: "Review",
      back: "Draft",
      bound: has("The lead may send the note back as often as needed.") ? null : 2,
      item: "I10",
    },
  ];
  // The stand-in's blind spot, keyed by a line of the source: the head's step is folded into the lead's review, so the
  // department head has no state, until Gaps sends States back naming the role (previous.json's reason).
  // A later round keeps what the previous result fixed, as the real agent changes only what the reason requires.
  const previous = await readJson(call, "/previous.json"); // a later round: the last result and why (Prepare writes it)
  const fixed =
    String(previous?.reason ?? "").includes("role department head") ||
    list(previous?.result?.states).some((s) => s?.id === "HeadApproval");
  if (has("The head signs last.") && !fixed) {
    const at = states.findIndex((s) => s.id === "HeadApproval");
    const review = states.find((s) => s.id === "Review");
    review.from.push(...states[at].from);
    review.next[0].to = states[at].next[0].to;
    states.splice(at, 1);
  }
  // Two sentences at odds (the lead signs first; the head may approve before): a conflict until the owner picks one.
  const conflicts =
    has("The head may approve before the lead.") && !answered("gap:conflict:I11+I15")
      ? [
          {
            items: ["I11", "I15"],
            note: "the department head approving before the team lead, or the lead signing first",
          },
        ]
      : [];
  // v1 final (fz8/s1): States asks the late decline itself (ListStates.md), so Gaps' own question about it is not asked again.
  const confirm = states.find((s) => s.id === "Confirm");
  const questions =
    has("The lead asks about a late decline.") &&
    confirm &&
    !answered("states:decline-after:Confirm")
      ? [
          {
            id: "states:decline-after:Confirm",
            about: "Confirm",
            question:
              "A decline at the confirmation ends the work as the lead's refusal does, after every approval: that end, or an end of its own?",
            options: ["that end", "an end of its own: notConfirmed"],
          },
        ]
      : [];
  // v1.1: the owner is asked whether the lead may send the reason on unchanged (the stricter reading is answered).
  if (has("The owner says the reason must change.") && !answered("states:condition:Review"))
    questions.push({
      id: "states:condition:Review",
      about: "Review",
      question: "May the lead send the request on with the reason unchanged?",
      options: ["Yes, the reason as it stands goes on", "No, the reason must change"],
    });
  await put(call, "/model/states.json", { states, ends, loops, conflicts, questions });
  return { outputs: {}, summary: `${states.length} states.` };
}
