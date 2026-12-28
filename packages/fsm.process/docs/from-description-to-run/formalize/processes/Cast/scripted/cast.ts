// Cast's stand-in: the sample's roles; a source letting anyone start makes two starting roles every visit (the check's bound).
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

const ROLES = [
  { name: "employee", kind: "person", from: ["I1", "I2"], starts: true },
  { name: "assistant", kind: "agent", from: ["I3", "I4"] },
  { name: "team lead", kind: "person", from: ["I8", "I9"] },
  { name: "department head", kind: "person", from: ["I14", "I15"] },
];
export async function ListRoles(call: Call) {
  const { has, answered } = await context(call);
  const roles = [...ROLES];
  const questions: any[] = [];
  if (has("Requests over ten days also need HR.")) {
    roles.push({ name: "HR", kind: "person", from: ["I21"] });
    if (!answered("cast:hr-acts"))
      questions.push({
        id: "cast:hr-acts",
        about: "I21",
        question: "Does HR approve after the department head, or only countersign?",
        options: ["approves after the head", "countersigns"],
      });
  }
  // A question Gaps also asks (a decline at the head's step, gap:no-decline:HeadApproval): Gaps merges the two.
  if (has("The head may also refuse a request.") && !answered("cast:head-declines"))
    questions.push({
      id: "cast:head-declines",
      about: "I15",
      question: "What happens when the department head declines the request?",
      options: ["the request is closed", "it goes back to the lead"],
    });
  // fz8 (small fixes): questions Data asks too (Data's stand-in, DATES and REFUSAL).
  if (has("The employee's dates are open to questions.")) {
    if (!answered("cast:employee-withdraw"))
      questions.push({
        id: "cast:employee-withdraw",
        about: "I1",
        question: "Can the employee withdraw the request?",
      });
    if (!answered("cast:who-gives-dates"))
      questions.push({
        id: "cast:who-gives-dates",
        about: "I1",
        question: "Does the employee give the dates themselves, or does the lead fill them in?",
        options: ["the employee", "the lead"],
      });
  }
  if (has("The head's refusal is open to questions.") && !answered("cast:head-refuses"))
    questions.push({
      id: "cast:head-refuses",
      about: "I15",
      question: "What happens when the department head refuses the request?",
      options: ["the request is closed", "it goes back to the lead"],
    });
  // A question of who signs first, which States also asks as a conflict (gap:conflict:I11+I15): never merged.
  if (has("The head may approve before the lead.") && !answered("cast:head-first"))
    questions.push({
      id: "cast:head-first",
      about: "I15",
      question: "Does the department head approve before the team lead signs?",
      options: ["the lead signs first", "either order"],
    });
  // Every answer raises another question: one new question per round, past the last analysis round (askLast).
  if (has("Every answer raises another question.")) {
    const n = [1, 2, 3, 4].find((k) => !answered(`cast:more-${k}`));
    if (n && n <= 3)
      questions.push({
        id: `cast:more-${n}`,
        about: "I1",
        question: `What else must the employee give, part ${n}?`,
        options: ["nothing else"],
      });
  }
  if (has("Anyone may start a request on the employee's behalf."))
    roles.push({ name: "anyone", kind: "person", from: ["I21"], starts: true });
  await put(call, "/model/cast.json", { roles, questions });
  return { outputs: {}, summary: `${roles.length} roles.` };
}
