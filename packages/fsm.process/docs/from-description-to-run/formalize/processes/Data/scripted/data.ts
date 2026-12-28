// Data's stand-in: the sample's parameters, variables and files.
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

// fz8 (small fixes): questions Cast asks too. Under DATES both concern the employee (the main actor), one pair with no
// options and one with other options: never merged. Under REFUSAL the same options as Cast's: merged, and left open
// when the answer names neither option.
const DATES = "The employee's dates are open to questions.";
const REFUSAL = "The head's refusal is open to questions.";
export async function ListData(call: Call) {
  const { has, answered } = await context(call);
  const questions: any[] = [];
  if (has(DATES)) {
    if (!answered("data:employee-reason"))
      questions.push({
        id: "data:employee-reason",
        about: "I1",
        question: "Is the employee's reason free text?",
      });
    if (!answered("data:dates-format"))
      questions.push({
        id: "data:dates-format",
        about: "I1",
        question: "Does the employee give the dates as a range or as single days?",
        options: ["a range", "single days"],
      });
  }
  if (has(REFUSAL) && !answered("data:head-refusal"))
    questions.push({
      id: "data:head-refusal",
      about: "I15",
      question: "What happens to the request when the department head refuses it?",
      options: ["the request is closed", "it goes back to the lead"],
    });
  const data = {
    parameters: [
      { name: "dates", type: "string", from: "I2" },
      { name: "reason", type: "string", from: "I2" },
      { name: "reviewWindowMs", type: "integer", from: "I25", default: 172800000 },
    ],
    variables: [
      { name: "leadVerdict", producedBy: ["I9"], usedBy: ["I15"] },
      { name: "headVerdict", producedBy: ["I15"], usedBy: ["I17"] },
    ],
    files: [
      {
        path: "note.md",
        producedBy: ["I4"],
        usedBy: ["I9"],
        parts: ["a taker for each open task"],
      },
      { path: "calendar-entry.md", producedBy: ["I17"], usedBy: ["I18"], result: true },
    ],
    questions,
  };
  await put(call, "/model/data.json", data);
  return { outputs: {}, summary: "Data listed." };
}
