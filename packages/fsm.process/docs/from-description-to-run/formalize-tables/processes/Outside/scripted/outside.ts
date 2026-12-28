// Outside's stand-in: the task list (read) and the calendar (written by the booking step).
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

export async function ListSystems(call: Call) {
  await context(call);
  const out = {
    systems: [
      {
        name: "team task list",
        from: ["I5"],
        actions: [
          { name: "read open tasks", writes: false, how: "agent reads the list a parameter names" },
        ],
        capabilities: [],
        fake: "a JSON file of open tasks",
      },
      {
        name: "team calendar",
        from: ["I16"],
        actions: [
          {
            name: "add the leave",
            writes: true,
            step: "I17",
            how: "agent writes calendar-entry.md for the calendar",
          },
        ],
        capabilities: ["may be offline"],
        fake: "a folder of calendar entries",
      },
    ],
    questions: [],
  };
  await put(call, "/model/outside.json", out);
  return { outputs: {}, summary: "2 systems." };
}
