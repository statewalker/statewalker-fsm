// Code's stand-in: one trigger, handler, prompt and stand-in file for the charted process, and the validator's verdict.
// A send-back's reason (a later round) is followed: the files are written again, the trigger marked revised.
type Call = {
  prompt: string;
  inputs: Record<string, any>;
  files: { read(p: string): AsyncIterable<Uint8Array>; write(p: string, c: Iterable<Uint8Array>): Promise<void> };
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
const put = (call: Call, p: string, v: unknown) => call.files.write(p, [new TextEncoder().encode(typeof v === "string" ? v : `${JSON.stringify(v, null, 2)}\n`)]);
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
// What the stand-in reads: the source's own lines (markers of the sample's variants) and the owner's answers by id.
async function context(call: Call) {
  const source = (await read(call, "/source.md")) ?? "";
  const answers = list(await readJson(call, "/model/answers.json"));
  return { has: (line: string) => source.split("\n").includes(line), answered: (id: string) => answers.some((a) => a?.id === id) };
}

export async function WriteCode(call: Call) {
  const model = (await readJson(call, "/model/model.json")) ?? {};
  const states = list(model.states?.states);
  const revised = /## How the previous visit ended/.test(call.prompt);
  const files: Record<string, string> = {
    "out/processes/Leave/triggers/leave.ts": `import { observe } from "@statewalker/fsm.process/triggers";\n${revised ? "// revised\n" : ""}${states.map((s) => `export const ${s.id} = observe({ watch: ["state:visit"] }, () => undefined);`).join("\n")}\n`,
    "out/processes/Leave/handlers/main/leave.ts": "export async function Review() {}\n",
    "out/processes/Leave/scripted/leave.ts": `${states.filter((s) => s.kind === "agent").map((s) => `export async function ${s.id}() { return { outputs: {} }; }`).join("\n")}\n`,
  };
  for (const s of states.filter((s) => s.kind === "agent")) files[`out/processes/Leave/prompts/${s.id}.md`] = `${s.outcome}\n`;
  for (const [p, t] of Object.entries(files)) await put(call, `/${p}`, t);
  await put(call, "/out/logs/validate.txt", "valid: Leave\n");
  // As the prompt asks: every file written, the validator's log included (the check accepts it).
  return { outputs: { written: [...Object.keys(files), "out/logs/validate.txt"] }, summary: `${Object.keys(files).length} files.` };
}
